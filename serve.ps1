# Tiny local static server for Windows (no Node or Python needed).
# Usage:  powershell -ExecutionPolicy Bypass -File .\serve.ps1
# Then open http://localhost:5173 on this PC, or the LAN address it prints
# on any device connected to the same Wi-Fi / network.

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$port = 5173
# Bind on every interface so phones and tablets on the same network can join.
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $port)
$listener.Start()
Write-Host "Scatter! is running at http://localhost:$port  (Ctrl+C to stop)"
$lanIps = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
  Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and $_.IPAddressToString -notlike "169.254.*" }
foreach ($ip in $lanIps) {
  Write-Host "Share with other devices:  http://$($ip.IPAddressToString):$port"
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".woff2" = "font/woff2"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
  ".json" = "application/json; charset=utf-8"
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream)
      $requestLine = $reader.ReadLine()
      while (($line = $reader.ReadLine()) -and $line.Length -gt 0) { }

      if (-not $requestLine) { continue }
      $parts = $requestLine -split " "
      $urlPath = if ($parts.Length -ge 2) { $parts[1].Split("?")[0] } else { "/" }
      $urlPath = [System.Uri]::UnescapeDataString($urlPath)
      if ($urlPath -eq "/") { $urlPath = "/index.html" }

      $relative = $urlPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      $filePath = [System.IO.Path]::GetFullPath((Join-Path $root $relative))

      if (-not $filePath.StartsWith($root + [System.IO.Path]::DirectorySeparatorChar) -or -not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not found")
        $headers = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
      } else {
        $body = [System.IO.File]::ReadAllBytes($filePath)
        $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
        $type = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $headers = "HTTP/1.1 200 OK`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
      }

      $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
      $stream.Write($headerBytes, 0, $headerBytes.Length)
      $stream.Write($body, 0, $body.Length)
      $stream.Flush()
    } catch {
      # Ignore a dropped connection and keep serving.
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
