# Chạy UR-06 ... UR-10 trên ỨNG DỤNG SPRING BOOT THẬT bằng Docker (cần image $image đã build như run-ur-extra.ps1).
# Chưa chạy trong lần cập nhật này; kết quả hiện có đến từ run-ur-service.sh.
$ErrorActionPreference='Stop'
$work=$PSScriptRoot
$image='ancu:review-202416598-e0a5145'
$network='ancu-review-202416598-deep'
$db="$network-db"
$app="$network-app"
function New-PrivateValue {
    ([Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')).Substring(0,48)
}
$env:MYSQL_ROOT_PASSWORD=New-PrivateValue
$env:ANCU_DB_ROOT_PASSWORD=$env:MYSQL_ROOT_PASSWORD
$env:ANCU_DB_APP_PASSWORD=New-PrivateValue
$env:AN_CU_BQL_PASSWORD=New-PrivateValue
$env:AN_CU_ACCOUNTANT_PASSWORD=New-PrivateValue
$env:MYSQL_PWD=$env:MYSQL_ROOT_PASSWORD
$env:MSYS_NO_PATHCONV='1'
$env:PLAYWRIGHT_MODULE="$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
$env:CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ANCU_DISPOSABLE_DEMO='1'
$env:PYTHONIOENCODING='utf-8'
$networkStarted=$false
$dbStarted=$false
$appStarted=$false
Push-Location (Join-Path $work 'SE_02')
try {
    docker network create $network | Out-Null
    if ($LASTEXITCODE -ne 0) {throw 'Network creation failed'}
    $networkStarted=$true
    docker run -d --name $db --network $network --network-alias mysql -e MYSQL_ROOT_PASSWORD mysql:8.4 --innodb-buffer-pool-size=64M | Out-Null
    if ($LASTEXITCODE -ne 0) {throw 'Database startup failed'}
    $dbStarted=$true
    $ErrorActionPreference='Continue'
    foreach ($attempt in 1..50) {
        docker exec -e "MYSQL_PWD=$env:MYSQL_ROOT_PASSWORD" $db mysql --host=127.0.0.1 --user=root --execute='SELECT 1' 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) {break}
        Start-Sleep -Seconds 1
    }
    $ErrorActionPreference='Stop'
    if ($LASTEXITCODE -ne 0) {throw 'Readiness check failed'}
    $accountSql = docker run --rm --network none --entrypoint java -e AN_CU_BQL_PASSWORD -e AN_CU_ACCOUNTANT_PASSWORD $image '-Dloader.main=com.example.backend.auth.DemoAccountSql' -cp app.jar org.springframework.boot.loader.launch.PropertiesLauncher
    if ($LASTEXITCODE -ne 0) {throw 'Demo account generation failed'}
    $sqlNames = @('01_schema','02_seed_demo','05_sprint2_receivables','06_seed_sprint2_demo',
        '07_account_active','08_sprint3_payments','10_ht3_completion','12_ht3_bluemoon_tables',
        '13_ht3_bluemoon_alter','15_v2_resident_event_detail','16_v2_vehicle_plate_key','17_v2_row_version')
    $sql = @(foreach ($sqlName in $sqlNames) { Get-Content -Raw -Encoding UTF8 "database/$sqlName.sql" })
    $sql += ($accountSql -join "`n")
    $sql += Get-Content -Raw -Encoding UTF8 database/09_seed_sprint3_demo.sql
    $provision = Get-Content -Raw -Encoding UTF8 scripts/provision-docker-demo.sh
    $grants = [regex]::Matches($provision,'(?m)^GRANT [^;]+;') | ForEach-Object Value
    $sql += "CREATE USER 'ancu_ci'@'%' IDENTIFIED BY '$env:ANCU_DB_APP_PASSWORD';"
    $sql += $grants
    $OutputEncoding=[System.Text.UTF8Encoding]::new($false)
    ($sql -join "`n") | docker exec -i -e "MYSQL_PWD=$env:MYSQL_ROOT_PASSWORD" $db mysql --user=root --default-character-set=utf8mb4
    if ($LASTEXITCODE -ne 0) {throw 'Demo provisioning failed'}
    $env:DB_PASSWORD=$env:ANCU_DB_APP_PASSWORD
    docker run -d --name $app --network $network -p 127.0.0.1::8080 -e DB_URL=jdbc:mysql://mysql:3306/an_cu_sprint1 -e DB_USER=ancu_ci -e DB_PASSWORD $image | Out-Null
    if ($LASTEXITCODE -ne 0) {throw 'App startup failed'}
    $appStarted=$true
    $env:AN_CU_API_URL="http://$(docker port $app 8080/tcp)"
    foreach ($attempt in 1..50) {
        try {
            $status=(Invoke-WebRequest "$env:AN_CU_API_URL/" -TimeoutSec 2).StatusCode
            if ($status -eq 200) {break}
        } catch {Start-Sleep -Seconds 1}
    }
    if ($status -ne 200) {throw 'App did not return HTTP 200'}
    $env:UR_DEEP_SQL=ConvertTo-Json -Compress @('docker','exec','-i','-e','MYSQL_PWD',$db,'mysql','--user=root','--default-character-set=utf8mb4')
    $env:UR_DEEP_LOG=Join-Path $work 'UR-deep-checks-that.log'
    node ../ur-deep-checks.mjs
    if ($LASTEXITCODE -ne 0) {throw "Deep checks exit code $LASTEXITCODE"}
    $env:UR_DEEP_SHOTS=Join-Path $work 'UR-deep-shots'
    $env:UR_DEEP_LOG=Join-Path $work 'UR-deep-browser-that.log'
    $env:UR_ONLY='UR-08'
    node ../ur-deep-browser.mjs
    if ($LASTEXITCODE -ne 0) {throw "Deep browser exit code $LASTEXITCODE"}
} finally {
    if ($appStarted) {docker rm -f $app | Out-Null}
    if ($dbStarted) {docker rm -fv $db | Out-Null}
    if ($networkStarted) {docker network rm $network | Out-Null}
    Pop-Location
}
