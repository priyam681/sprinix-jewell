<?php
// Public support form for the Filigree theme. Upload to the website and open it in a browser.
// Uses PHP mail(); send a test request and confirm that both emails arrive.
const SUPPORT_EMAIL = 'sprinixtechnologies@gmail.com';
const FROM_EMAIL = 'no-reply@sprinix.com'; // Must be a sender that this server may use.
const MAX_BYTES = 5242880;

$fields = ['first_name' => 'First name', 'last_name' => 'Last name', 'email' => 'Email address',
    'store_url' => 'Store URL', 'theme' => 'Theme name', 'subject' => 'Subject', 'message' => 'Problem description'];
$errors = [];
$sent = false;
$value = fn ($k) => trim(is_string($_POST[$k] ?? null) ? $_POST[$k] : '');
$e = fn ($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
$line = fn ($s) => str_replace(["\r", "\n"], ' ', $s); // Stops header injection.

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && $value('website') === '') {
    foreach ($fields as $k => $label) {
        if ($value($k) === '' || strlen($value($k)) > ($k === 'message' ? 5000 : 200)) {
            $errors[] = "$label is required (and must not be too long).";
        }
    }
    if (!filter_var($value('email'), FILTER_VALIDATE_EMAIL)) $errors[] = 'Enter a valid email address.';
    if (!filter_var($value('store_url'), FILTER_VALIDATE_URL)) $errors[] = 'Enter the full store URL, including http.';

    $file = null;
    $upload = $_FILES['screenshot'] ?? null;
    if ($upload && $upload['error'] !== UPLOAD_ERR_NO_FILE) {
        $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/gif' => 'gif', 'image/webp' => 'webp'];
        $type = $upload['error'] === UPLOAD_ERR_OK ? mime_content_type($upload['tmp_name']) : '';
        if (!isset($types[$type]) || $upload['size'] > MAX_BYTES) {
            $errors[] = 'Upload a JPG, PNG, GIF or WebP image up to 5 MB.';
        } else {
            $file = ['type' => $type, 'name' => 'screenshot.' . $types[$type], 'data' => file_get_contents($upload['tmp_name'])];
        }
    }

    // One request per minute per visitor, so the auto-reply cannot be used to flood an inbox.
    $lock = sys_get_temp_dir() . '/support-' . md5($_SERVER['REMOTE_ADDR'] ?? '');
    if (!$errors && is_file($lock) && time() - filemtime($lock) < 60) $errors[] = 'Please wait a minute and try again.';

    if (!$errors) {
        $body = '';
        foreach ($fields as $k => $label) $body .= "$label: " . $value($k) . "\n";
        $subject = $line($value('subject'));
        $headers = ['From' => FROM_EMAIL, 'Reply-To' => $value('email'), 'MIME-Version' => '1.0'];
        if ($file) {
            $b = bin2hex(random_bytes(16));
            $headers['Content-Type'] = "multipart/mixed; boundary=\"$b\"";
            $body = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n$body\r\n"
                . "--$b\r\nContent-Type: {$file['type']}; name=\"{$file['name']}\"\r\nContent-Transfer-Encoding: base64\r\n"
                . "Content-Disposition: attachment; filename=\"{$file['name']}\"\r\n\r\n" . chunk_split(base64_encode($file['data'])) . "--$b--";
        } else {
            $headers['Content-Type'] = 'text/plain; charset=UTF-8';
        }
        if (mail(SUPPORT_EMAIL, mb_encode_mimeheader($subject), $body, $headers)) {
            touch($lock);
            // Auto-reply. It repeats no visitor text, so it cannot carry someone else's message.
            mail($value('email'), 'We received your theme support request',
                "Thank you for contacting theme support.\nWe reply within 2 business days.\n",
                ['From' => FROM_EMAIL, 'Reply-To' => SUPPORT_EMAIL, 'Content-Type' => 'text/plain; charset=UTF-8']);
            $sent = true;
        } else {
            $errors[] = 'The message could not be sent. Email ' . SUPPORT_EMAIL . ' instead.';
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Theme support</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:600px;margin:0 auto;padding:24px}label{display:block;margin:14px 0 4px}input,textarea,button{font:inherit;width:100%;box-sizing:border-box;padding:10px}button{margin-top:18px}.trap{position:absolute;left:-9999px}</style>
</head>
<body>
<h1>Theme support</h1>
<?php if ($sent): ?>
  <p role="status">Thank you. Your request has been sent, and a confirmation is on its way to your email.</p>
<?php else: ?>
  <?php foreach ($errors as $error): ?><p role="alert"><?= $e($error) ?></p><?php endforeach ?>
  <form method="post" enctype="multipart/form-data">
    <?php foreach ($fields as $k => $label): ?>
      <label for="<?= $k ?>"><?= $label ?><?= $k === 'store_url' ? ' (example: http://www.storename.myshopify.com)' : '' ?></label>
      <?php if ($k === 'message'): ?>
        <textarea id="<?= $k ?>" name="<?= $k ?>" rows="6" maxlength="5000" required><?= $e($value($k)) ?></textarea>
      <?php else: ?>
        <input id="<?= $k ?>" name="<?= $k ?>" type="<?= $k === 'email' ? 'email' : ($k === 'store_url' ? 'url' : 'text') ?>" maxlength="200" required
          value="<?= $e($value($k) ?: ($k === 'theme' ? 'Filigree' : '')) ?>">
      <?php endif ?>
    <?php endforeach ?>
    <label for="screenshot">Screenshot (optional, image up to 5 MB)</label>
    <input id="screenshot" name="screenshot" type="file" accept="image/*">
    <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button type="submit">Send request</button>
  </form>
<?php endif ?>
</body>
</html>
