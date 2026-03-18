<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$filename = $_GET['file'] ?? '';
if (!$filename) {
    echo json_encode(['success' => false, 'message' => 'No filename provided']);
    exit;
}

$filename = basename($filename);
$filepath = 'projects/' . $filename;

if (file_exists($filepath)) {
    echo file_get_contents($filepath);
} else {
    echo json_encode(['success' => false, 'message' => 'File not found']);
}
