<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function reply(int $status, array $value): void {
    http_response_code($status);
    echo json_encode($value, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
set_exception_handler(function (Throwable $error): void {
    error_log('[GGGS accounts] ' . $error->getMessage());
    reply(500, ['error' => 'Account service unavailable. Please retry later.']);
});
$secure = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['error' => 'POST required.']);
}
$origin = ($secure ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
if (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== $origin) {
    reply(403, ['error' => 'Origin not allowed.']);
}
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
    reply(403, ['error' => 'Cross-site request rejected.']);
}
$type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($type !== 'application/json') reply(415, ['error' => 'Send JSON.']);
$raw = file_get_contents('php://input', false, null, 0, 40001);
if ($raw === false || strlen($raw) > 40000) reply(413, ['error' => 'Request too large.']);
$input = json_decode($raw, true);
if (!is_array($input)) reply(400, ['error' => 'Invalid JSON.']);
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('GGGSAccount');
session_set_cookie_params([
    'lifetime' => 0, 'path' => '/', 'secure' => $secure,
    'httponly' => true, 'samesite' => 'Lax'
]);
if (!session_start()) throw new RuntimeException('Session failure');
$now = time();
if ((isset($_SESSION['last']) && $now - $_SESSION['last'] > 7200)
    || (isset($_SESSION['issued']) && $now - $_SESSION['issued'] > 86400)) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['last'] = $now;
$_SESSION['issued'] = $_SESSION['issued'] ?? $now;
$_SESSION['csrf'] = $_SESSION['csrf'] ?? bin2hex(random_bytes(32));
$action = $input['action'] ?? '';
if (!is_string($action)) reply(400, ['error' => 'Invalid action.']);
if ($action === 'session') {
    reply(200, ['ok' => true, 'csrf' => $_SESSION['csrf'], 'username' => $_SESSION['username'] ?? null]);
}
if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
    reply(403, ['error' => 'Session changed. Please retry.']);
}
if ($action === 'logout') {
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    reply(200, ['ok' => true, 'csrf' => $_SESSION['csrf'], 'username' => null]);
}
$allowed = ['register', 'login', 'load', 'save', 'profile', 'profile-save', 'profiles', 'daily', 'activity'];
if (!in_array($action, $allowed, true)) reply(400, ['error' => 'Unknown action.']);
$prefix = "<?php http_response_code(404); exit; ?>\n";
$handle = fopen(__DIR__ . '/accounts-data.php', 'c+b');
if (!$handle || !flock($handle, LOCK_EX)) throw new RuntimeException('Storage lock failed');
$stored = stream_get_contents($handle);
if ($stored === false) throw new RuntimeException('Storage read failed');
$db = ['users' => [], 'limits' => []];
if ($stored !== '') {
    if (substr($stored, 0, strlen($prefix)) !== $prefix) throw new RuntimeException('Invalid storage prefix');
    $db = json_decode(substr($stored, strlen($prefix)), true);
    if (!is_array($db) || !isset($db['users'], $db['limits'])) throw new RuntimeException('Corrupt storage');
}
$dirty = false;
function finish(int $status, array $body): void {
    global $db, $prefix, $handle, $dirty;
    if ($dirty) {
        $payload = $prefix . json_encode($db, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        rewind($handle);
        $offset = 0;
        while ($offset < strlen($payload)) {
            $n = fwrite($handle, substr($payload, $offset));
            if ($n === false || $n === 0) throw new RuntimeException('Storage write failed');
            $offset += $n;
        }
        if (!ftruncate($handle, strlen($payload)) || !fflush($handle)) throw new RuntimeException('Storage flush failed');
    }
    flock($handle, LOCK_UN);
    fclose($handle);
    reply($status, $body);
}
function award(array &$user, int $points): void {
    $user['rewards']['balance'] += $points;
    $user['rewards']['lifetime'] += $points;
}
function prepare(array &$user): bool {
    $changed = false;
    if (!isset($user['profile'])) {
        $user['profile'] = ['avatar' => 'person', 'hidden' => false, 'title' => 'Member'];
        $changed = true;
    }
    if (!isset($user['rewards'])) {
        $user['rewards'] = [
            'balance' => 100, 'lifetime' => 100, 'daily' => '', 'visits' => 0,
            'games' => [], 'day' => '', 'seconds' => 0, 'playPoints' => 0,
            'explorePoints' => 0, 'dayGames' => [], 'views' => [],
            'lastActivity' => 0, 'lastGame' => ''
        ];
        $changed = true;
    }
    return $changed;
}
function publicProfile(array $user): array {
    $r = $user['rewards'];
    $badges = [['id' => 'member', 'name' => 'Member', 'description' => 'Created a GGGS account.']];
    if (count($r['games']) >= 5) $badges[] = ['id' => 'explorer', 'name' => 'Explorer', 'description' => 'Visited five different games.'];
    if ($r['visits'] >= 7) $badges[] = ['id' => 'regular', 'name' => 'Regular', 'description' => 'Claimed a daily reward on seven days.'];
    if ($r['lifetime'] >= 1000) $badges[] = ['id' => 'dedicated', 'name' => 'Dedicated', 'description' => 'Earned 1,000 lifetime points.'];
    return [
        'username' => $user['username'], 'avatar' => $user['profile']['avatar'],
        'hidden' => $user['profile']['hidden'], 'title' => $user['profile']['title'],
        'level' => 1 + intdiv($r['lifetime'], 100), 'points' => $r['lifetime'], 'badges' => $badges
    ];
}
function ownProfile(array $user): array {
    $p = publicProfile($user);
    $p['balance'] = $user['rewards']['balance'];
    $p['dailyAvailable'] = $user['rewards']['daily'] !== gmdate('Y-m-d');
    $p['titles'] = array_column($p['badges'], 'name');
    return $p;
}
foreach ($db['limits'] as $key => $limit) {
    if ($limit['until'] <= $now) {
        unset($db['limits'][$key]);
        $dirty = true;
    }
}
if ($action === 'register' || $action === 'login') {
    $username = $input['username'] ?? '';
    $password = $input['password'] ?? '';
    if (!is_string($username) || !preg_match('/\A[A-Za-z0-9_]{3,24}\z/', $username)
        || !is_string($password) || strlen($password) < 12 || strlen($password) > 72 || strpos($password, "\0") !== false) {
        finish(400, ['error' => 'Username: 3-24 letters, digits or underscores. Password: 12-72 bytes.']);
    }
    $key = strtolower($username);
    $ipKey = 'ip:' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $userKey = 'user:' . $key;
    foreach ([$ipKey => 30, $userKey => 10] as $k => $limit) {
        if (($db['limits'][$k]['count'] ?? 0) >= $limit) finish(429, ['error' => 'Too many attempts. Retry in 15 minutes.']);
    }
    foreach ([$ipKey, $userKey] as $k) {
        if (!isset($db['limits'][$k])) $db['limits'][$k] = ['count' => 0, 'until' => $now + 900];
        $db['limits'][$k]['count']++;
    }
    $dirty = true;
    $algorithm = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    if ($action === 'register') {
        if (isset($db['users'][$key])) finish(409, ['error' => 'Username unavailable.']);
        $db['users'][$key] = [
            'username' => $username, 'password_hash' => password_hash($password, $algorithm),
            'created' => gmdate('c'), 'data' => new stdClass()
        ];
    } else {
        $dummy = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
        $valid = password_verify($password, $db['users'][$key]['password_hash'] ?? $dummy);
        if (!$valid || !isset($db['users'][$key])) finish(401, ['error' => 'Incorrect username or password.']);
        if (password_needs_rehash($db['users'][$key]['password_hash'], $algorithm)) {
            $db['users'][$key]['password_hash'] = password_hash($password, $algorithm);
        }
    }
    unset($db['limits'][$userKey]);
    prepare($db['users'][$key]);
    session_regenerate_id(true);
    $_SESSION['user'] = $key;
    $_SESSION['username'] = $db['users'][$key]['username'];
    $_SESSION['issued'] = $now;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    finish(200, ['ok' => true, 'username' => $_SESSION['username'], 'csrf' => $_SESSION['csrf']]);
}
if ($action === 'profiles') {
    $query = $input['query'] ?? '';
    if (!is_string($query) || strlen($query) > 24) finish(400, ['error' => 'Invalid search.']);
    $offset = max(0, (int)($input['offset'] ?? 0));
    $rows = [];
    foreach ($db['users'] as &$entry) {
        if (prepare($entry)) $dirty = true;
        if ($query === '' || stripos($entry['username'], $query) !== false) $rows[] = publicProfile($entry);
    }
    unset($entry);
    usort($rows, function (array $a, array $b): int { return strcasecmp($a['username'], $b['username']); });
    $slice = array_slice($rows, $offset, 40);
    finish(200, ['ok' => true, 'profiles' => $slice, 'next' => $offset + 40 < count($rows) ? $offset + 40 : null]);
}
$key = $_SESSION['user'] ?? '';
if (!isset($db['users'][$key])) finish(401, ['error' => 'Please log in first.']);
$user =& $db['users'][$key];
if (prepare($user)) $dirty = true;
if ($action === 'load' || $action === 'save') {
    if ($action === 'save') {
        if (!isset($input['data']) || !is_array($input['data'])) finish(400, ['error' => 'Data must be an object or array.']);
        if (strlen(json_encode($input['data'], JSON_THROW_ON_ERROR)) > 32768) finish(413, ['error' => 'Saved data limit: 32 KiB.']);
        $user['data'] = $input['data'];
        $dirty = true;
    }
    finish(200, ['ok' => true, 'username' => $user['username'], 'data' => $user['data']]);
}
if ($action === 'profile-save') {
    $avatar = $input['avatar'] ?? '';
    $title = $input['title'] ?? '';
    $hidden = $input['hidden'] ?? null;
    $titles = array_column(publicProfile($user)['badges'], 'name');
    if (!in_array($avatar, ['person', 'star', 'planet', 'bolt'], true)
        || !in_array($title, $titles, true) || !is_bool($hidden)) finish(400, ['error' => 'Invalid profile selection.']);
    $user['profile'] = ['avatar' => $avatar, 'title' => $title, 'hidden' => $hidden];
    $dirty = true;
}
if ($action === 'daily') {
    $today = gmdate('Y-m-d');
    if ($user['rewards']['daily'] === $today) finish(409, ['error' => 'Daily reward already claimed. Resets at midnight UTC.']);
    $user['rewards']['daily'] = $today;
    $user['rewards']['visits']++;
    award($user, 25);
    $dirty = true;
}
if ($action === 'activity') {
    $id = $input['id'] ?? '';
    $games = ['slope', 'love-tester', 'labubu-rides-a-cart', 'baldi-plus', 'drive-mad', 'minecraft-1-5-2', 'tunnel-rush', 'flappy-bird', 'eaglercraft-26-2', 'baby-musical-instruments', 'geometry-dash', 'minecraft-pocket-edition'];
    $views = ['music', 'credits', 'notes', 'focus'];
    if (!is_string($id) || !in_array($id, array_merge($games, $views), true)) finish(400, ['error' => 'Unknown activity.']);
    $r =& $user['rewards'];
    if ($r['day'] !== gmdate('Y-m-d')) {
        $r['day'] = gmdate('Y-m-d');
        $r['seconds'] = 0;
        $r['playPoints'] = 0;
        $r['explorePoints'] = 0;
        $r['dayGames'] = [];
        $r['views'] = [];
        $r['lastActivity'] = 0;
        $r['lastGame'] = '';
    }
    $dirty = true;
    if (in_array($id, $games, true)) {
        if (!in_array($id, $r['games'], true)) $r['games'][] = $id;
        if (!in_array($id, $r['dayGames'], true)) {
            $r['dayGames'][] = $id;
            if ($r['explorePoints'] < 25) {
                award($user, 5);
                $r['explorePoints'] += 5;
            }
        }
        $elapsed = $now - $r['lastActivity'];
        if ($r['lastGame'] === $id && $elapsed >= 0 && $elapsed <= 45) {
            $r['seconds'] += min(30, $elapsed);
        }
        $r['lastActivity'] = $now;
        $r['lastGame'] = $id;
        while ($r['seconds'] >= 300 && $r['playPoints'] < 100) {
            $r['seconds'] -= 300;
            $r['playPoints'] += 20;
            award($user, 20);
        }
    } else {
        $r['lastActivity'] = 0;
        $r['lastGame'] = '';
        if (!in_array($id, $r['views'], true)) {
            $r['views'][] = $id;
            award($user, 5);
        }
    }
}
finish(200, ['ok' => true, 'profile' => ownProfile($user)]);
