package org.example.snorojning.photo;

import java.util.List;
import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/areas/{areaId}/photos")
public class AreaPhotoController {

    private final AreaPhotoService photoService;

    public AreaPhotoController(AreaPhotoService photoService) {
        this.photoService = photoService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PhotoResponse> upload(
            @PathVariable UUID areaId,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(201).body(photoService.upload(areaId, file));
    }

    @GetMapping
    public List<PhotoResponse> list(@PathVariable UUID areaId) {
        return photoService.list(areaId);
    }

    @GetMapping("/{photoId}")
    public ResponseEntity<byte[]> download(@PathVariable UUID areaId, @PathVariable UUID photoId) {
        PhotoDownload photo = photoService.download(areaId, photoId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .cacheControl(CacheControl.noCache())
                .body(photo.content());
    }
}