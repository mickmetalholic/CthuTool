#requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string[]]$Roots,
    [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string[]]$Keywords,
    [string[]]$Extensions = @(),
    [string[]]$ExcludeRoots = @(),
    [ValidateRange(0, 64)][int]$MaxDepth = 10,
    [ValidateRange(1, 1000000)][int]$MaxEntries = 200000,
    [ValidateRange(1, 10000)][int]$MaxResults = 200,
    [ValidateRange(1, 3600)][int]$MaxSeconds = 60
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'Nas.Common.ps1')

foreach ($keyword in $Keywords) { if ([string]::IsNullOrWhiteSpace($keyword)) { throw 'Empty keywords are not allowed.' } }
$rootPaths = @($Roots | ForEach-Object { ConvertTo-NasPath $_ } | Sort-Object -Unique)
$excluded = @($script:NasBlockedRoot) + @($ExcludeRoots | ForEach-Object { ConvertTo-NasPath $_ })
$extensionSet = @($Extensions | ForEach-Object { if ($_.StartsWith('.')) { $_.ToLowerInvariant() } else { '.' + $_.ToLowerInvariant() } })
$queue = [Collections.Generic.Queue[object]]::new()
foreach ($root in $rootPaths) {
    foreach ($deny in $excluded) {
        if (Test-NasPathWithin $root $deny) { throw 'Requested search root is excluded; no filesystem access was attempted.' }
    }
    $queue.Enqueue([pscustomobject]@{ Path = $root; Depth = 0 })
}
$results = [Collections.Generic.List[object]]::new()
$errors = [Collections.Generic.List[object]]::new()
$reasons = [Collections.Generic.HashSet[string]]::new()
$seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
$watch = [Diagnostics.Stopwatch]::StartNew()
$entries = 0
$directories = 0
$excludedCount = 0
$linkCount = 0
$depthLimitedCount = 0
$stopSearch = $false

while ($queue.Count -gt 0 -and -not $stopSearch) {
    if ($watch.Elapsed.TotalSeconds -ge $MaxSeconds) { $null = $reasons.Add('TimeLimit'); break }
    $next = $queue.Dequeue()
    if (-not $seen.Add($next.Path)) { continue }
    try {
        $path = Assert-NasPath $next.Path
        $folder = Get-Item -LiteralPath $path -Force -ErrorAction Stop
        if (-not $folder.PSIsContainer) { throw 'Search roots must be directories.' }
        $directories++
        $items = @(Get-ChildItem -LiteralPath $path -Force -ErrorAction Stop)
        foreach ($entry in $items) {
            if ($entries -ge $MaxEntries) { $null = $reasons.Add('EntryLimit'); $stopSearch = $true; break }
            if ($watch.Elapsed.TotalSeconds -ge $MaxSeconds) { $null = $reasons.Add('TimeLimit'); $stopSearch = $true; break }
            $entries++
            $candidate = ConvertTo-NasPath $entry.FullName
            $skip = $false
            foreach ($deny in $excluded) {
                if (Test-NasPathWithin $candidate $deny) { $skip = $true; break }
            }
            if ($skip -or $entry.Name -in @('#recycle', '.snapshot', '@eaDir', '.git', '.caltrash', '.calnotes', '.yacreaderlibrary')) {
                $excludedCount++
                continue
            }
            if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { $linkCount++; continue }
            $matchesKeyword = $false
            foreach ($keyword in $Keywords) {
                if ($entry.Name.IndexOf($keyword, [StringComparison]::OrdinalIgnoreCase) -ge 0) { $matchesKeyword = $true; break }
            }
            $matchesExtension = $extensionSet.Count -eq 0 -or (-not $entry.PSIsContainer -and $entry.Extension.ToLowerInvariant() -in $extensionSet)
            if ($matchesKeyword -and $matchesExtension) {
                $results.Add([pscustomobject]@{
                    Path = $candidate
                    Kind = if ($entry.PSIsContainer) { 'Directory' } else { 'File' }
                    Bytes = if ($entry.PSIsContainer) { $null } else { $entry.Length }
                    Extension = if ($entry.PSIsContainer) { $null } else { $entry.Extension }
                    LastWriteTimeUtc = $entry.LastWriteTimeUtc.ToString('o')
                })
                if ($results.Count -ge $MaxResults) { $null = $reasons.Add('ResultLimit'); $stopSearch = $true; break }
            }
            if ($entry.PSIsContainer) {
                if ($next.Depth -lt $MaxDepth) {
                    $queue.Enqueue([pscustomobject]@{ Path = $candidate; Depth = $next.Depth + 1 })
                } else { $depthLimitedCount++ }
            }
        }
    } catch {
        $errors.Add([pscustomobject]@{ Path = $next.Path; Error = $_.Exception.Message })
    }
}
if ($depthLimitedCount -gt 0) { $null = $reasons.Add('DepthLimit') }
[pscustomobject]@{
    Roots = $rootPaths
    Keywords = $Keywords
    ExcludedRoots = $excluded
    MaxDepth = $MaxDepth
    ScannedDirectories = $directories
    InspectedEntries = $entries
    SkippedExcludedEntries = $excludedCount
    SkippedReparsePoints = $linkCount
    DepthLimitedDirectories = $depthLimitedCount
    CompleteWithinDeclaredScope = $reasons.Count -eq 0 -and $errors.Count -eq 0
    StopReasons = @($reasons | Sort-Object)
    Errors = @($errors.ToArray())
    Results = @($results.ToArray())
    ElapsedSeconds = [Math]::Round($watch.Elapsed.TotalSeconds, 2)
} | ConvertTo-Json -Depth 7
