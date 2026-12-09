<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(array $body, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(['error' => 'POST required.'], 405);
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $requestHost = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];

    if (
        !is_string($originHost) ||
        strcasecmp($originHost, $requestHost) !== 0
    ) {
        respond(['error' => 'Origin not allowed.'], 403);
    }
}

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');

session_name('GGGSPresence');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => !empty($_SERVER['HTTPS']) &&
        $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax'
]);

if (!session_start()) {
    respond(['error' => 'Could not start presence session.'], 500);
}

if (!isset($_SESSION['presence_key'])) {
    $_SESSION['presence_key'] = bin2hex(random_bytes(16));
    $_SESSION['presence_label'] =
        'Guest ' . strtoupper(bin2hex(random_bytes(3)));
}

$key = $_SESSION['presence_key'];
$label = $_SESSION['presence_label'];

session_write_close();

$storage = __DIR__ . '/online-data.php';
$prefix = "<?php http_response_code(404); exit; ?>\n";
$handle = fopen($storage, 'c+');

if ($handle === false) {
    respond(['error' => 'Presence storage is unavailable.'], 500);
}

if (!flock($handle, LOCK_EX)) {
    fclose($handle);
    respond(['error' => 'Presence storage is busy.'], 503);
}

$raw = stream_get_contents($handle);
$visitors = [];

if (is_string($raw) && $raw !== '') {
    if (strncmp($raw, $prefix, strlen($prefix)) !== 0) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'Invalid presence storage.'], 500);
    }

    $decoded = json_decode(substr($raw, strlen($prefix)), true);

    if (!is_array($decoded)) {
        flock($handle, LOCK_UN);
        fclose($handle);
        respond(['error' => 'Invalid presence data.'], 500);
    }

    $visitors = $decoded;
}

$now = time();

foreach ($visitors as $visitorKey => $visitor) {
    if (
        !is_array($visitor) ||
        ($visitor['last_seen'] ?? 0) <= $now - 60
    ) {
        unset($visitors[$visitorKey]);
    }
}

$visitors[$key] = [
    'label' => $label,
    'last_seen' => $now
];

$encoded = json_encode($visitors);

if ($encoded === false) {
    flock($handle, LOCK_UN);
    fclose($handle);
    respond(['error' => 'Could not encode presence data.'], 500);
}

$payload = $prefix . $encoded;

rewind($handle);

$written = fwrite($handle, $payload);
$success = $written === strlen($payload);

if ($success) {
    $success = ftruncate($handle, strlen($payload));
}

if ($success) {
    $success = fflush($handle);
}

flock($handle, LOCK_UN);
fclose($handle);

if (!$success) {
    respond(['error' => 'Could not save presence data.'], 500);
}

$people = [];

foreach ($visitors as $visitorKey => $visitor) {
    $people[] = [
        'name' => $visitor['label'],
        'you' => $visitorKey === $key
    ];
}

usort($people, function (array $a, array $b): int {
    return strcmp($a['name'], $b['name']);
});

respond([
    'count' => count($people),
    'people' => $people
]);
