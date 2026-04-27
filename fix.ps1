$path = (Get-Item ".\script.js").FullName
$bytes = [System.IO.File]::ReadAllBytes($path)
$content = [System.Text.Encoding]::UTF8.GetString($bytes)
$lines = $content -split "`n"

Write-Host "Total lines: $($lines.Count)"

# Build new lines array
$newLines = @()

# Lines 0-489: keep as-is (before the break)
for ($i = 0; $i -lt 490; $i++) {
    $newLines += $lines[$i]
}

# Line 490 replacement: close checkDivision + start showHint
$newLines += '                ui.showHintModal("식을 문장으로 다시 확인해봐!");'
$newLines += '            }'
$newLines += '        }'
$newLines += '    },'
$newLines += ''
$newLines += '    showHint() {'

# Lines 491-530: keep as-is (the good showHint body with Fair Share)
for ($i = 491; $i -le 530; $i++) {
    $newLines += $lines[$i]
}

# After line 530 (which is `        }`), add the missing else block
$newLines += '        } else {'
$newLines += '            msg = "자리 수를 하나씩 해볼까?";'
$newLines += '        }'

# Skip the duplicate block (lines 531-558) and continue from line 559 (const hintBody)
# But we need the blank line before const hintBody
$newLines += ''

for ($i = 559; $i -lt $lines.Count; $i++) {
    $newLines += $lines[$i]
}

# Join and write
$newContent = $newLines -join "`n"
Write-Host "New content length: $($newContent.Length)"
Write-Host "New lines count: $($newLines.Count)"

# Write with UTF-8 no BOM
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllBytes($path, $utf8NoBom.GetBytes($newContent))

Write-Host "File fixed successfully!"

# Verify by reading back
$verifyBytes = [System.IO.File]::ReadAllBytes($path)
$verifyContent = [System.Text.Encoding]::UTF8.GetString($verifyBytes)
$verifyLines = $verifyContent -split "`n"
Write-Host "Verification - lines: $($verifyLines.Count)"
Write-Host "Line 490: $($verifyLines[490])"
Write-Host "Line 491: $($verifyLines[491])"
Write-Host "Line 495: $($verifyLines[495])"
Write-Host "Line 535: $($verifyLines[535])"
Write-Host "Line 540: $($verifyLines[540])"
