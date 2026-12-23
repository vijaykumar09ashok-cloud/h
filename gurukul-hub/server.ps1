# Zero-dependency PowerShell HTTP Dev Server for Gurukul Hub
param(
  [int]$Port = 5173
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.pdf'  = 'application/pdf'
  '.woff2'= 'font/woff2'
  '.txt'  = 'text/plain; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Gurukul Hub dev server running at $prefix"
Write-Host "Serving directory: $root"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $urlPath = [Uri]::UnescapeDataString($request.Url.AbsolutePath)
      if ($urlPath -eq '/' -or [string]::IsNullOrWhiteSpace($urlPath)) {
        $urlPath = '/index.html'
      }

      $relPath = $urlPath.TrimStart('/').Replace('/', [IO.Path]::DirectorySeparatorChar)
      $fullPath = [IO.Path]::GetFullPath((Join-Path $root $relPath))

      if (-not $fullPath.StartsWith([IO.Path]::GetFullPath($root), [StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $bytes = [Text.Encoding]::UTF8.GetBytes('Forbidden')
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
        continue
      }

      if (-not (Test-Path $fullPath -PathType Leaf)) {
        # SPA fallback to index.html for extension-less routes
        if ([IO.Path]::GetExtension($fullPath) -eq '') {
          $fullPath = Join-Path $root 'index.html'
        } else {
          $response.StatusCode = 404
          $bytes = [Text.Encoding]::UTF8.GetBytes("Not Found: $urlPath")
          $response.OutputStream.Write($bytes, 0, $bytes.Length)
          continue
        }
      }

      $ext = [IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = $mimeTypes[$ext]
      if (-not $contentType) { $contentType = 'application/octet-stream' }

      $bytes = [IO.File]::ReadAllBytes($fullPath)
      $response.ContentType = $contentType
      $response.ContentLength64 = $bytes.Length
      $response.Headers.Add('Cache-Control', 'no-cache, no-store, must-revalidate')
      $response.StatusCode = 200
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      try {
        $response.StatusCode = 500
        $errBytes = [Text.Encoding]::UTF8.GetBytes("Server Error: $($_.Exception.Message)")
        $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
      } catch {}
    } finally {
      try { $response.OutputStream.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
