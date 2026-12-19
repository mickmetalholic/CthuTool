#requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$PlanPath,
    [switch]$Execute,
    [string]$ConfirmedPlanSha256
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'Nas.Common.ps1')
$completed = [Collections.Generic.List[object]]::new()
try {
    $localPlan = Assert-NasPath $PlanPath
    if ($localPlan.StartsWith('\\')) { throw 'Keep the manifest in a local workspace, not on the NAS.' }
    # Hash exactly the bytes being parsed, avoiding a read/hash race.
    $planBytes = [IO.File]::ReadAllBytes($localPlan)
    $planDigest = [Security.Cryptography.SHA256]::HashData($planBytes)
    $planHash = [Convert]::ToHexString($planDigest)
    $planText = [Text.Encoding]::UTF8.GetString($planBytes).TrimStart([char]0xFEFF)
    $jsonOptions = @{ InputObject = $planText; ErrorAction = 'Stop' }
    if ((Get-Command ConvertFrom-Json).Parameters.ContainsKey('DateKind')) { $jsonOptions.DateKind = 'String' }
    $plan = ConvertFrom-Json @jsonOptions
    if ('SchemaVersion' -notin $plan.PSObject.Properties.Name -or $plan.SchemaVersion -ne 1 -or
        'Items' -notin $plan.PSObject.Properties.Name -or @($plan.Items).Count -eq 0) {
        throw 'A nonempty SchemaVersion=1 file-copy manifest is required.'
    }
    if ($Execute -and ([string]::IsNullOrWhiteSpace($ConfirmedPlanSha256) -or $ConfirmedPlanSha256 -ne $planHash)) {
        throw 'Execution requires the exact SHA-256 of the plan already shown to and confirmed by the user.'
    }
    $checks = [Collections.Generic.List[object]]::new()
    $destinations = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $newDirectories = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($item in @($plan.Items)) {
        try {
            $snapshot = Get-NasSnapshot $item
            if ($snapshot.Destination -notmatch '^\\\\KAELTHAS\\([^\\]+)\\.+') {
                throw 'Destination must be a file under a canonical KAELTHAS share.'
            }
            $shareRoot = '\\KAELTHAS\' + $matches[1]
            if (-not (Test-Path -LiteralPath $shareRoot -PathType Container -ErrorAction Stop)) { throw 'The destination share is unavailable.' }
            if (-not $destinations.Add($snapshot.Destination)) { throw 'Two plan items resolve to the same destination.' }
            if (Test-Path -LiteralPath $snapshot.Destination -ErrorAction Stop) { throw 'Destination already exists; resolve and approve the conflict first.' }
            $parent = [IO.Path]::GetDirectoryName($snapshot.Destination)
            while (-not (Test-Path -LiteralPath $parent -ErrorAction Stop)) {
                $null = $newDirectories.Add($parent)
                $parent = [IO.Path]::GetDirectoryName($parent)
            }
            if (-not (Test-Path -LiteralPath $parent -PathType Container -ErrorAction Stop)) { throw 'A destination ancestor is an existing file.' }
            $checks.Add([pscustomobject]@{ Status = 'Ready'; Item = $snapshot; Error = $null })
        } catch {
            $checks.Add([pscustomobject]@{ Status = 'Blocked'; Item = $item; Error = $_.Exception.Message })
        }
    }
    # Reject destinations that are also required as directories by another item.
    foreach ($check in $checks) {
        if ($check.Status -eq 'Ready' -and $newDirectories.Contains($check.Item.Destination)) {
            $check.Status = 'Blocked'
            $check.Error = 'One destination is also an ancestor directory of another destination.'
        }
    }
    $blockedCount = @($checks | Where-Object Status -eq 'Blocked').Count
    $totalBytes = [long]0
    foreach ($check in $checks) { if ($check.Status -eq 'Ready') { $totalBytes += [long]$check.Item.Bytes } }
    $summary = [ordered]@{
        Status = if ($blockedCount -gt 0) { 'Blocked' } elseif ($Execute) { 'Executing' } else { 'PreviewOnly' }
        PlanSha256 = $planHash
        FileCount = @($plan.Items).Count
        ReadyBytes = $totalBytes
        BlockedCount = $blockedCount
        NewDirectories = @($newDirectories | Sort-Object)
        Items = @($checks.ToArray())
    }
    if (-not $Execute -or $blockedCount -gt 0) {
        [pscustomobject]$summary | ConvertTo-Json -Depth 9
        if ($Execute -and $blockedCount -gt 0) { exit 1 }
        exit 0
    }
    foreach ($check in $checks) {
        $completed.Add((Copy-NasFileNoReplace $check.Item))
    }
    [pscustomobject]@{
        Status = 'Completed'
        PlanSha256 = $planHash
        FileCount = $completed.Count
        Bytes = ($completed | Measure-Object Bytes -Sum).Sum
        VerifiedCopies = @($completed.ToArray())
        SourceFilesPreserved = $true
    } | ConvertTo-Json -Depth 8
} catch {
    [pscustomobject]@{
        Status = 'Failed'
        Error = $_.Exception.Message
        CompletedCopies = @($completed.ToArray())
        AutomaticCleanupAttempted = $false
    } | ConvertTo-Json -Depth 8
    exit 1
}
