param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$settings = Get-Content -Raw (Join-Path $projectRoot 'deploy.settings.json') | ConvertFrom-Json
$identity = Join-Path ([Environment]::GetFolderPath('UserProfile')) $settings.identityRelativeToUserProfile
if (-not (Test-Path -LiteralPath $identity -PathType Leaf)) { throw "SSH key missing: $identity. Obtain it through a secure channel; never put it in the repository." }
$target = $settings.remotePath
$backup = $settings.backupPath
if ($target -ne '/home/franciscaninter/wp.intersmarthosting.in/sites/dps') { throw 'Deployment target changed. Review and update the explicit path guard before deploying.' }
if ($backup -ne '/home/franciscaninter/wp.intersmarthosting.in/sites/.deploy-backups') { throw 'Unexpected backup path.' }
$connection = "$($settings.sshUser)@$($settings.sshHost)"
$sshArgs = @('-i', $identity, '-p', "$($settings.sshPort)", '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes')
Push-Location $projectRoot
try {
    $pending = @(git status --porcelain -- @($settings.publishPaths))
    if ($LASTEXITCODE -ne 0) { throw 'Unable to inspect repository status.' }
    if ($pending.Count -gt 0) { throw 'Website paths contain uncommitted changes. Coordinate with the active editor and commit the intended snapshot first.' }
    $commit = git rev-parse --short HEAD
    if ($LASTEXITCODE -ne 0) { throw 'Unable to resolve HEAD.' }
    & ssh @sshArgs $connection "test -d '$target' && test ! -L '$target' && test `"`$(realpath '$target')`" = '$target'"
    if ($LASTEXITCODE -ne 0) { throw 'Remote target validation failed. No files uploaded.' }
    if ($CheckOnly) { Write-Output "Preflight passed: $commit -> ${connection}:$target"; return }
    $runId = [Guid]::NewGuid().ToString('N')
    $archive = Join-Path ([IO.Path]::GetTempPath()) "dps-$runId.tar"
    $remoteArchive = "/tmp/dps-$runId.tar"
    & git -c core.autocrlf=false archive --format=tar "--output=$archive" $commit -- @($settings.publishPaths)
    if ($LASTEXITCODE -ne 0) { throw 'Unable to create committed website archive.' }
    & scp -i $identity -P $settings.sshPort -o BatchMode=yes -o StrictHostKeyChecking=yes $archive "${connection}:$remoteArchive"
    if ($LASTEXITCODE -ne 0) { throw "Upload failed. Local archive retained: $archive" }
    $backupFile = "$backup/dps-$commit-$runId.tar.gz"
    $publish = "set -eu; test -d '$target'; test ! -L '$target'; test `"`$(realpath '$target')`" = '$target'; mkdir -p '$backup'; chmod 700 '$backup'; umask 077; tar -czf '$backupFile' -C '$target' .; umask 022; tar --no-same-owner --no-same-permissions -xf '$remoteArchive' -C '$target'; rm -- '$remoteArchive'; printf '%s\n' 'Published $commit' 'Backup: $backupFile'"
    & ssh @sshArgs $connection $publish
    if ($LASTEXITCODE -ne 0) { throw "Remote publish failed. Inspect the target and backup before retrying. Local archive: $archive" }
    foreach ($relative in @('index.html', 'css/main.css', 'js/main.js')) {
        # Hash the committed bytes, not a checkout that may use CRLF on Windows.
        $gitProcess = New-Object System.Diagnostics.Process
        $gitProcess.StartInfo.FileName = 'git'
        $gitProcess.StartInfo.Arguments = "show ${commit}:$relative"
        $gitProcess.StartInfo.WorkingDirectory = $projectRoot
        $gitProcess.StartInfo.UseShellExecute = $false
        $gitProcess.StartInfo.RedirectStandardOutput = $true
        $gitProcess.StartInfo.CreateNoWindow = $true
        [void]$gitProcess.Start()
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try { $expected = ([BitConverter]::ToString($sha.ComputeHash($gitProcess.StandardOutput.BaseStream))).Replace('-', '').ToLowerInvariant() }
        finally { $sha.Dispose() }
        $gitProcess.WaitForExit()
        if ($gitProcess.ExitCode -ne 0) { throw "Unable to hash committed file: $relative" }
        $gitProcess.Dispose()
        $actual = & ssh @sshArgs $connection "sha256sum '$target/$relative'"
        if ($LASTEXITCODE -ne 0 -or ($actual -split '\s+')[0] -ne $expected) { throw "Verification failed: $relative" }
    }
    Remove-Item -LiteralPath $archive
    Write-Output "Verified index.html, css/main.css and js/main.js. Site: $($settings.siteUrl)"
} finally { Pop-Location }
