<?php

declare(strict_types=1);

namespace app\controllers\api;

use Yii;
use app\components\ApiController;
use yii\web\BadRequestHttpException;
use yii\web\Response;
use yii\web\ServerErrorHttpException;

/**
 * Controller REST para síntese de voz neural (Edge TTS pt-BR-AntonioNeural) com cache em disco.
 */
class TtsController extends ApiController
{
    /** Endpoint público para o Guia 3D sem necessidade de autenticação prévia */
    protected array $publicActions = ['*'];

    protected function verbs()
    {
        return [
            'speak' => ['POST', 'OPTIONS'],
        ];
    }

    /**
     * Gera (ou retorna do cache) o áudio MP3 para o texto informado.
     * Body JSON: { "text": "...", "voice": "pt-BR-AntonioNeural" }
     */
    public function actionSpeak()
    {
        $body = $this->body();
        $text = trim((string)($body['text'] ?? ''));
        if ($text === '') {
            throw new BadRequestHttpException('Campo "text" é obrigatório.');
        }

        if (mb_strlen($text, 'UTF-8') > 2500) {
            $text = mb_substr($text, 0, 2500, 'UTF-8');
        }

        $voice = trim((string)($body['voice'] ?? 'pt-BR-AntonioNeural'));
        if (!preg_match('/^[A-Za-z0-9\-]+$/', $voice)) {
            $voice = 'pt-BR-AntonioNeural';
        }

        $cacheDir = Yii::getAlias('@runtime/tts');
        if (!is_dir($cacheDir) && !@mkdir($cacheDir, 0775, true) && !is_dir($cacheDir)) {
            throw new ServerErrorHttpException('Não foi possível criar diretório de cache TTS.');
        }

        $hash = substr(hash('sha256', $voice . ':' . $text), 0, 20);
        $outPath = $cacheDir . DIRECTORY_SEPARATOR . $hash . '.mp3';

        if (!file_exists($outPath) || filesize($outPath) === 0) {
            $generated = $this->synthesizeWithEdgeTts($text, $voice, $outPath);
            if (!$generated || !file_exists($outPath) || filesize($outPath) === 0) {
                @unlink($outPath);
                throw new ServerErrorHttpException('Falha ao gerar áudio TTS via edge-tts.');
            }
        }

        $mp3Bytes = @file_get_contents($outPath);
        if ($mp3Bytes === false) {
            throw new ServerErrorHttpException('Falha ao ler arquivo de áudio em cache.');
        }

        $response = Yii::$app->response;
        $response->format = Response::FORMAT_RAW;
        $response->headers->set('Content-Type', 'audio/mpeg');
        $response->headers->set('Cache-Control', 'public, max-age=86400');
        $response->headers->set('Content-Length', (string)strlen($mp3Bytes));
        $response->data = $mp3Bytes;

        return $response;
    }

    /**
     * Síntese direta via WebSocket Edge TTS em PHP puro (sem dependência de Python).
     */
    private function synthesizeWithPhpWebSocket(string $text, string $voice, string $outPath): bool
    {
        $trustedToken = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
        $unixSec = time();
        $ticks = $unixSec + 11644473600;
        $ticks -= ($ticks % 300);
        $ticksStr = (string)$ticks . '0000000';
        $secMsGec = strtoupper(hash('sha256', $ticksStr . $trustedToken));
        $connId = bin2hex(random_bytes(16));

        $path = "/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken={$trustedToken}&Sec-MS-GEC={$secMsGec}&Sec-MS-GEC-Version=2-143.0.3650.75&ConnectionId={$connId}";

        $ctx = stream_context_create([
            'ssl' => [
                'verify_peer' => true,
                'verify_peer_name' => true,
            ],
        ]);

        $sock = @stream_socket_client(
            'tls://speech.platform.bing.com:443',
            $errno,
            $errstr,
            10,
            STREAM_CLIENT_CONNECT,
            $ctx
        );
        if (!$sock) {
            return false;
        }
        stream_set_timeout($sock, 12);

        $wsKey = base64_encode(random_bytes(16));
        $handshake =
            "GET {$path} HTTP/1.1\r\n" .
            "Host: speech.platform.bing.com\r\n" .
            "Upgrade: websocket\r\n" .
            "Connection: Upgrade\r\n" .
            "Sec-WebSocket-Key: {$wsKey}\r\n" .
            "Sec-WebSocket-Version: 13\r\n" .
            "Origin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold\r\n" .
            "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0\r\n\r\n";

        fwrite($sock, $handshake);

        $respHeaders = '';
        while (!str_contains($respHeaders, "\r\n\r\n")) {
            $line = fgets($sock, 4096);
            if ($line === false) {
                fclose($sock);
                return false;
            }
            $respHeaders .= $line;
        }
        if (!str_contains($respHeaders, '101')) {
            fclose($sock);
            return false;
        }

        $ts = gmdate('D M d Y H:i:s') . ' GMT+0000 (Coordinated Universal Time)';
        $configMsg =
            "X-Timestamp:{$ts}\r\n" .
            "Content-Type:application/json; charset=utf-8\r\n" .
            "Path:speech.config\r\n\r\n" .
            '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":false,"wordBoundaryEnabled":false},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}';

        $this->wsSendText($sock, $configMsg);

        $reqId = bin2hex(random_bytes(16));
        $escapedText = htmlspecialchars($text, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $ssmlMsg =
            "X-RequestId:{$reqId}\r\n" .
            "Content-Type:application/ssml+xml\r\n" .
            "X-Timestamp:{$ts}\r\n" .
            "Path:ssml\r\n\r\n" .
            "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='pt-BR'>" .
            "<voice name='{$voice}'><prosody pitch='+0Hz' rate='+6%' volume='+0%'>{$escapedText}</prosody></voice>" .
            "</speak>";

        $this->wsSendText($sock, $ssmlMsg);

        $mp3Data = '';
        $done = false;
        while (!$done && !feof($sock)) {
            $frame = $this->wsReadFrame($sock);
            if ($frame === null) {
                break;
            }
            $opcode = $frame['opcode'];
            $payload = $frame['payload'];

            if ($opcode === 0x8) {
                break;
            }
            if ($opcode === 0x9) {
                $this->wsSendFrame($sock, 0xA, $payload);
                continue;
            }
            if ($opcode === 0x1 && str_contains($payload, 'Path:turn.end')) {
                $done = true;
                break;
            }
            if ($opcode === 0x2 && strlen($payload) >= 2) {
                $hdrLen = unpack('n', substr($payload, 0, 2))[1];
                if (strlen($payload) > 2 + $hdrLen) {
                    $hdr = substr($payload, 2, $hdrLen);
                    if (str_contains($hdr, 'Path:audio')) {
                        $mp3Data .= substr($payload, 2 + $hdrLen);
                    }
                }
            }
        }

        fclose($sock);

        if (strlen($mp3Data) < 100) {
            return false;
        }

        return @file_put_contents($outPath, $mp3Data) !== false;
    }

    private function wsSendText($sock, string $text): void
    {
        $this->wsSendFrame($sock, 0x1, $text);
    }

    private function wsSendFrame($sock, int $opcode, string $payload): void
    {
        $len = strlen($payload);
        $header = chr(0x80 | ($opcode & 0x0F));
        if ($len <= 125) {
            $header .= chr(0x80 | $len);
        } elseif ($len <= 65535) {
            $header .= chr(0x80 | 126) . pack('n', $len);
        } else {
            $header .= chr(0x80 | 127) . pack('J', $len);
        }
        $mask = random_bytes(4);
        $masked = '';
        for ($i = 0; $i < $len; $i++) {
            $masked .= $payload[$i] ^ $mask[$i % 4];
        }
        fwrite($sock, $header . $mask . $masked);
    }

    private function wsReadExact($sock, int $n): ?string
    {
        $buf = '';
        while (strlen($buf) < $n) {
            $chunk = fread($sock, $n - strlen($buf));
            if ($chunk === false || $chunk === '') {
                return null;
            }
            $buf .= $chunk;
        }
        return $buf;
    }

    private function wsReadFrame($sock): ?array
    {
        $b = $this->wsReadExact($sock, 2);
        if ($b === null) {
            return null;
        }
        $b1 = ord($b[0]);
        $b2 = ord($b[1]);
        $opcode = $b1 & 0x0F;
        $masked = ($b2 & 0x80) !== 0;
        $len = $b2 & 0x7F;

        if ($len === 126) {
            $ext = $this->wsReadExact($sock, 2);
            if ($ext === null) return null;
            $len = unpack('n', $ext)[1];
        } elseif ($len === 127) {
            $ext = $this->wsReadExact($sock, 8);
            if ($ext === null) return null;
            $len = unpack('J', $ext)[1];
        }

        $maskKey = $masked ? $this->wsReadExact($sock, 4) : '';
        if ($masked && $maskKey === null) return null;

        $payload = $len > 0 ? $this->wsReadExact($sock, $len) : '';
        if ($payload === null) return null;

        if ($masked && $len > 0) {
            for ($i = 0; $i < $len; $i++) {
                $payload[$i] = $payload[$i] ^ $maskKey[$i % 4];
            }
        }

        return ['opcode' => $opcode, 'payload' => $payload];
    }

    private function synthesizeWithEdgeTts(string $text, string $voice, string $outPath): bool
    {
        $candidates = PHP_OS_FAMILY === 'Windows'
            ? [
                ['python', '-m', 'edge_tts'],
                ['py', '-3', '-m', 'edge_tts'],
                ['edge-tts'],
            ]
            : [
                ['python3', '-m', 'edge_tts'],
                ['python', '-m', 'edge_tts'],
                ['edge-tts'],
            ];

        $argsTail = [
            '--voice', $voice,
            '--rate=+6%',
            '--text', $text,
            '--write-media', $outPath,
        ];

        foreach ($candidates as $prefix) {
            $cmd = array_merge($prefix, $argsTail);
            $descriptors = [
                0 => ['pipe', 'r'],
                1 => ['pipe', 'w'],
                2 => ['pipe', 'w'],
            ];

            $proc = @proc_open($cmd, $descriptors, $pipes);
            if (!is_resource($proc)) {
                continue;
            }

            fclose($pipes[0]);
            stream_get_contents($pipes[1]);
            stream_get_contents($pipes[2]);
            fclose($pipes[1]);
            fclose($pipes[2]);

            $exitCode = proc_close($proc);
            if ($exitCode === 0 && file_exists($outPath) && filesize($outPath) > 0) {
                return true;
            }
        }

        return false;
    }
}
