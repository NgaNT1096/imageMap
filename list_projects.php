<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$directory = 'projects/';
if (!is_dir($directory)) {
    mkdir($directory, 0777, true);
}

$files = glob($directory . '*.json');
$projects = [];

foreach ($files as $file) {
    if (is_file($file)) {
        $projects[] = [
            'filename' => basename($file),
            'mtime' => filemtime($file),
            'size' => filesize($file)
        ];
    }
}

usort($projects, function($a, $b) {
    return $b['mtime'] - $a['mtime'];
});

echo json_encode(['success' => true, 'projects' => $projects]);
