[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$Destination = (Join-Path $HOME '.cursor/skills')
)

$ErrorActionPreference = 'Stop'
$sourceRoot = Join-Path (Split-Path -Parent $PSScriptRoot) 'skills'
foreach ($name in 'rpbw', 'rpbw-plus', 'rpbw-handoff', 'story-scope-review', 'review-plan', 'review-implementation', 'debug-workflow') {
    $source = Join-Path $sourceRoot "$name/SKILL.md"
    $folder = Join-Path $Destination $name
    $target = Join-Path $folder 'SKILL.md'
    if (Test-Path -LiteralPath $target) {
        if ((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $target).Hash) {
            Write-Warning "Kept the existing $target. Compare with $source to update it manually."
        } else {
            Write-Output "Already installed $name"
        }
        continue
    }
    if ($PSCmdlet.ShouldProcess($target, 'Install Cursor skill')) {
        $absoluteFolder = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($folder)
        [void][System.IO.Directory]::CreateDirectory($absoluteFolder)
        [System.IO.File]::Copy($source, (Join-Path $absoluteFolder 'SKILL.md'), $false)
        Write-Output "Installed $target"
    }
}
