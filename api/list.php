<?php
header('Content-Type: application/json');

$directory = '../projects/';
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

// Sort by mtime descending
usort($projects, function($a, $b) {
    return $b['mtime'] - $a['mtime'];
});

echo json_encode(['success' => true, 'projects' => $projects]);
