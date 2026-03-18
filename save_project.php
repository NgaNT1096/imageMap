<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'No data received']);
    exit;
}

$projectName = $data['name'] ?? 'project_' . date('Y-m-d_H-i-s');
$filename = preg_replace('/[^a-zA-Z0-9_-]/', '_', $projectName) . '.json';

// Handle Image Saving if provided as base64
$imageName = null;
if (!empty($data['imageData']) && !empty($data['imageFileName'])) {
    $imgData = $data['imageData'];
    if (preg_match('/^data:image\/(\w+);base64,/', $imgData, $type)) {
        $imgData = substr($imgData, strpos($imgData, ',') + 1);
        $type = strtolower($type[1]); // jpg, png, etc

        if (!in_array($type, ['jpg', 'jpeg', 'gif', 'png'])) {
            // Invalid image type
        } else {
            $imgData = base64_decode($imgData);
            $imageName = 'img_' . time() . '_' . preg_replace('/[^a-zA-Z0-9_-]/', '_', $data['imageFileName']);
            // Add extension if missing
            if (!str_ends_with($imageName, '.' . $type)) {
                $imageName .= '.' . $type;
            }
            file_put_contents('uploads/' . $imageName, $imgData);
            // Reference image in the JSON
            $data['imagePath'] = 'uploads/' . $imageName;
            unset($data['imageData']); // Don't save large base64 in JSON
        }
    }
}

$filepath = 'projects/' . $filename;

if (file_put_contents($filepath, json_encode($data, JSON_PRETTY_PRINT))) {
    echo json_encode(['success' => true, 'filename' => $filename, 'imageName' => $imageName]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to write project file']);
}
