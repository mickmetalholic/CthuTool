# Shared path guards and no-replace copy primitive. Requires PowerShell 7.2+ on Windows.
Set-StrictMode -Version Latest
$script:NasBlockedRoot = '\\KAELTHAS\00.Sports\P'

function ConvertTo-NasPath {
    param([Parameter(Mandatory)][string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path)) { throw 'An absolute filesystem path is required.' }
    $value = $Path.Replace('/', '\')
    if ($value.StartsWith('\\?\UNC\', [StringComparison]::OrdinalIgnoreCase)) {
        $value = '\\' + $value.Substring(8)
    } elseif ($value.StartsWith('\\?\', [StringComparison]::OrdinalIgnoreCase)) {
        $value = $value.Substring(4)
    }
    if ($value -notmatch '^(?:[A-Za-z]:\\|\\\\[^\\]+\\[^\\]+)') {
        throw 'Use an absolute drive path or a UNC share path.'
    }
    if ($value -match '^[A-Za-z]:\\') {
        $drive = Get-PSDrive -Name $value.Substring(0, 1) -PSProvider FileSystem -ErrorAction Stop
        $driveRoot = if ($drive.DisplayRoot) { $drive.DisplayRoot } else { $drive.Root }
        $value = $driveRoot.TrimEnd('\') + '\' + $value.Substring(3)
    }
    $value = [IO.Path]::GetFullPath($value)
    $segments = if ($value.StartsWith('\\')) { $value.Substring(2).Split('\') } else { $value.Substring(3).Split('\') }
    foreach ($segment in $segments) {
        if (-not $segment) { continue }
        if ($segment -match '[ .]$|[<>:"|?*\x00-\x1f]' -or
            $segment -match '^(?i:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)') {
            throw 'Ambiguous, reserved, wildcard, or alternate-stream path rejected.'
        }
    }
    if ($value.StartsWith('\\')) {
        if ($value -notmatch '^\\\\KAELTHAS\\[^\\]+(?:\\|$)') {
            throw 'Only the canonical KAELTHAS UNC hostname is supported; do not use aliases.'
        }
        $value = '\\KAELTHAS\' + $value.Substring(11)
    }
    if ($value.Length -gt [IO.Path]::GetPathRoot($value).Length) { $value = $value.TrimEnd('\') }
    return $value
}

function Test-NasPathWithin {
    param([string]$Path, [string]$Root)
    $p = $Path.TrimEnd('\')
    $r = $Root.TrimEnd('\')
    return $p.Equals($r, [StringComparison]::OrdinalIgnoreCase) -or
        $p.StartsWith($r + '\', [StringComparison]::OrdinalIgnoreCase)
}

function Assert-NasPath {
    param([Parameter(Mandatory)][string]$Path)
    $canonical = ConvertTo-NasPath $Path
    if (Test-NasPathWithin $canonical $script:NasBlockedRoot) {
        throw 'The excluded NAS directory is blocked before filesystem access.'
    }
    $ancestors = [Collections.Generic.List[string]]::new()
    $cursor = $canonical
    while ($cursor) {
        $ancestors.Add($cursor)
        if ($cursor.TrimEnd('\').Equals([IO.Path]::GetPathRoot($cursor).TrimEnd('\'), [StringComparison]::OrdinalIgnoreCase)) { break }
        $parent = [IO.Path]::GetDirectoryName($cursor)
        if (-not $parent -or $parent -eq $cursor) { break }
        $cursor = $parent
    }
    # Inspect ancestors first, so a junction is rejected before touching descendants.
    for ($ancestorIndex = $ancestors.Count - 1; $ancestorIndex -ge 0; $ancestorIndex--) {
        $cursor = $ancestors[$ancestorIndex]
        if (Test-Path -LiteralPath $cursor -ErrorAction Stop) {
            $entry = Get-Item -LiteralPath $cursor -Force -ErrorAction Stop
            if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
                throw 'Reparse points and paths through them are not supported.'
            }
        }
    }
    return $canonical
}

function Get-NasSnapshot {
    param([Parameter(Mandatory)]$Item)
    foreach ($field in @('Source', 'Destination', 'Bytes', 'LastWriteTimeUtc')) {
        if ($field -notin $Item.PSObject.Properties.Name) { throw "Plan item is missing $field." }
    }
    if ('Action' -in $Item.PSObject.Properties.Name -and $Item.Action -ne 'Copy') {
        throw 'Only explicit Copy actions are supported by this helper.'
    }
    if ($Item.Bytes -isnot [long] -and $Item.Bytes -isnot [int]) { throw 'Bytes must be an integer.' }
    if ([long]$Item.Bytes -lt 0) { throw 'Bytes cannot be negative.' }
    $source = Assert-NasPath ([string]$Item.Source)
    $destination = Assert-NasPath ([string]$Item.Destination)
    $file = Get-Item -LiteralPath $source -Force -ErrorAction Stop
    if ($file.PSIsContainer) { throw 'Expand source directories to an explicit per-file plan first.' }
    # Some PowerShell versions deserialize ISO timestamps as DateTime automatically.
    # Avoid a string cast that would drop sub-second precision.
    $timeValue = $Item.LastWriteTimeUtc
    $expectedTime = if ($timeValue -is [DateTime]) {
        $timeValue.ToUniversalTime()
    } elseif ($timeValue -is [DateTimeOffset]) {
        $timeValue.UtcDateTime
    } else {
        if ([string]$timeValue -notmatch '(?:Z|[+-]\d{2}:\d{2})$') { throw 'LastWriteTimeUtc must include an explicit timezone.' }
        [DateTimeOffset]::Parse([string]$timeValue, [Globalization.CultureInfo]::InvariantCulture).UtcDateTime
    }
    if ($file.Length -ne [long]$Item.Bytes -or $file.LastWriteTimeUtc.Ticks -ne $expectedTime.Ticks) {
        throw "Source changed since planning: $source"
    }
    $expectedHash = $null
    if ('SourceSha256' -in $Item.PSObject.Properties.Name -and $Item.SourceSha256) {
        $expectedHash = [string]$Item.SourceSha256
        if ($expectedHash -notmatch '^[a-fA-F0-9]{64}$') { throw 'Invalid SourceSha256.' }
        if ((Get-FileHash -LiteralPath $source -Algorithm SHA256 -ErrorAction Stop).Hash -ne $expectedHash) {
            throw "Source hash changed since planning: $source"
        }
    }
    return [pscustomobject]@{
        Source = $source
        Destination = $destination
        Bytes = [long]$file.Length
        LastWriteTimeUtc = $file.LastWriteTimeUtc.ToString('o')
        SourceSha256 = $expectedHash
    }
}

function Copy-NasFileNoReplace {
    param([Parameter(Mandatory)]$Item)
    $snapshot = Get-NasSnapshot $Item
    $source = $snapshot.Source
    $destination = $snapshot.Destination
    if (Test-Path -LiteralPath $destination -ErrorAction Stop) { throw "Destination already exists: $destination" }
    $parent = [IO.Path]::GetDirectoryName($destination)
    $null = Assert-NasPath $parent
    $temporary = Join-Path $parent ('.nas-copy-' + [Guid]::NewGuid().ToString('N') + '.partial')
    $null = Assert-NasPath $temporary
    $inputStream = $null
    $outputStream = $null
    $digest = $null
    try {
        # The source is locked against writes/deletes for the duration of copying.
        $inputStream = [IO.File]::Open($source, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
        $lockedTime = [IO.File]::GetLastWriteTimeUtc($source)
        if ($inputStream.Length -ne $snapshot.Bytes -or
            $lockedTime.Ticks -ne ([DateTimeOffset]::Parse($snapshot.LastWriteTimeUtc).UtcDateTime.Ticks)) {
            throw 'Source changed before its copy lock was acquired.'
        }
        $null = [IO.Directory]::CreateDirectory($parent)
        $null = Assert-NasPath $temporary
        $outputStream = [IO.File]::Open($temporary, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        $digest = [Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
        $buffer = [byte[]]::new(4MB)
        while (($read = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $digest.AppendData($buffer, 0, $read)
            $outputStream.Write($buffer, 0, $read)
        }
        $outputStream.Flush($true)
        $outputStream.Dispose()
        $outputStream = $null
        $sourceHash = [Convert]::ToHexString($digest.GetHashAndReset())
        if ($snapshot.SourceSha256 -and $snapshot.SourceSha256 -ne $sourceHash) { throw 'Source digest does not match approved snapshot.' }
        $temporaryInfo = Get-Item -LiteralPath $temporary -Force -ErrorAction Stop
        $targetHash = (Get-FileHash -LiteralPath $temporary -Algorithm SHA256 -ErrorAction Stop).Hash
        if ($temporaryInfo.Length -ne $snapshot.Bytes -or $targetHash -ne $sourceHash) {
            throw 'Copied file failed size/SHA-256 verification.'
        }
        [IO.File]::SetLastWriteTimeUtc($temporary, $lockedTime)
        $null = Assert-NasPath $destination
        # The two-argument Move never replaces an existing destination.
        [IO.File]::Move($temporary, $destination)
        return [pscustomobject]@{ Source = $source; Destination = $destination; Bytes = $snapshot.Bytes; Sha256 = $targetHash }
    } catch {
        throw "Copy stopped. Source=$source; Destination=$destination; PossiblePartial=$temporary; Reason=$($_.Exception.Message)"
    } finally {
        if ($outputStream) { $outputStream.Dispose() }
        if ($inputStream) { $inputStream.Dispose() }
        if ($digest) { $digest.Dispose() }
    }
}
