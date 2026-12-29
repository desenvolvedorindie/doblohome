<?php
$trustedToken = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
$unixSec = time();
$ticks = $unixSec + 11644473600;
$ticks -= ($ticks % 300);
$ticksStr = (string)$ticks . '0000000';
$secMsGec = strtoupper(hash('sha256', $ticksStr . $trustedToken));
$connId = bin2hex(random_bytes(16));
$path = "/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken={$trustedToken}&Sec-MS-GEC={$secMsGec}&Sec-MS-GEC-Version=2-143.0.3650.75&ConnectionId={$connId}";

$sock = stream_socket_client('tls://speech.platform.bing.com:443', $errno, $errstr, 10);
if (!$sock) { echo "Connect failed: $errno $errstr\n"; exit(1); }
$wsKey = base64_encode(random_bytes(16));
$handshake =
    "GET {$path} HTTP/1.1\r\n" .
    "Host: speech.platform.bing.com\r\n" .
    "Upgrade: websocket\r\n" .
    "Connection: Upgrade\r\n" .
    "Sec-WebSocket-Key: {$wsKey}\r\n" .
    "Sec-WebSocket-Version: 13\r\n" .
    "Pragma: no-cache\r\n" .
    "Cache-Control: no-cache\r\n" .
    "Origin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold\r\n" .
    "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0\r\n\r\n";
fwrite($sock, $handshake);
$resp = '';
while (!str_contains($resp, "\r\n\r\n")) {
    $line = fgets($sock, 4096);
    if ($line === false) break;
    $resp .= $line;
}
echo "Handshake:\n$resp\n";
