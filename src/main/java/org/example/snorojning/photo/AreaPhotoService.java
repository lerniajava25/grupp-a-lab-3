package org.example.snorojning.photo;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.example.snorojning.area.Area;
import org.example.snorojning.area.AreaService;
import org.example.snorojning.common.BadRequestException;
import org.example.snorojning.common.NotFoundException;
import org.example.snorojning.common.StorageException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class AreaPhotoService {

    private static final long MAX_SIZE = 10L * 1024 * 1024;

    private final AreaService areaService;
    private final AreaPhotoRepository photoRepository;
    private final ObjectStorageService objectStorageService;
    private final SnowImageAnalysisService snowImageAnalysisService;

    public AreaPhotoService(
            AreaService areaService,
            AreaPhotoRepository photoRepository,
            ObjectStorageService objectStorageService,
            SnowImageAnalysisService snowImageAnalysisService) {
        this.areaService = areaService;
        this.photoRepository = photoRepository;
        this.objectStorageService = objectStorageService;
        this.snowImageAnalysisService = snowImageAnalysisService;
    }

    public PhotoResponse upload(UUID areaId, MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("Bilden får inte vara tom.");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new BadRequestException("Bilden får vara högst 10 MB.");
        }

        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String extension = switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new BadRequestException("Tillåtna bildformat är JPEG, PNG och WebP.");
        };

        Area area = areaService.findArea(areaId);
        String objectKey = areaId + "/" + UUID.randomUUID() + extension;
        byte[] image;
        try {
            image = file.getBytes();
        } catch (IOException exception) {
            throw new StorageException("Kunde inte läsa den uppladdade bilden.", exception);
        }
        try (InputStream inputStream = new ByteArrayInputStream(image)) {
            objectStorageService.put(objectKey, contentType, inputStream, image.length);
        } catch (IOException exception) {
            throw new StorageException("Kunde inte läsa den uppladdade bilden.", exception);
        }

        AreaPhoto photo = new AreaPhoto(area, objectKey, safeFilename(file.getOriginalFilename()),
                contentType, file.getSize());
        photo.setSnowAnalysis(snowImageAnalysisService.analyze(image, contentType));
        return response(photoRepository.save(photo), areaId);
    }

    @Transactional(readOnly = true)
    public List<PhotoResponse> list(UUID areaId) {
        areaService.findArea(areaId);
        return photoRepository.findByAreaIdOrderByCreatedAtDesc(areaId).stream()
                .map(photo -> response(photo, areaId))
                .toList();
    }

    @Transactional(readOnly = true)
    public PhotoDownload download(UUID areaId, UUID photoId) {
        AreaPhoto photo = photoRepository.findByIdAndAreaId(photoId, areaId)
                .orElseThrow(() -> new NotFoundException("Bilden hittades inte."));
        try {
            return new PhotoDownload(objectStorageService.get(photo.getObjectKey()), photo.getContentType());
        } catch (IOException exception) {
            throw new StorageException("Kunde inte läsa bilden från fillagringen.", exception);
        }
    }

    private PhotoResponse response(AreaPhoto photo, UUID areaId) {
        return new PhotoResponse(photo.getId(), photo.getOriginalFilename(), photo.getContentType(),
                photo.getSize(), photo.getCreatedAt(), "/api/areas/" + areaId + "/photos/" + photo.getId(),
                photo.getContainsSnow(), photo.getSnowAnalysisStatus());
    }

    private String safeFilename(String filename) {
        String safeName = filename == null || filename.isBlank() ? "image" : filename;
        safeName = safeName.replaceAll("[\\\\/\\p{Cntrl}]", "_");
        return safeName.length() <= 255 ? safeName : safeName.substring(safeName.length() - 255);
    }
}