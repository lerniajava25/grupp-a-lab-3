package org.example.snorojning.photo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AreaPhotoRepository extends JpaRepository<AreaPhoto, UUID> {

    List<AreaPhoto> findByAreaIdOrderByCreatedAtDesc(UUID areaId);

    Optional<AreaPhoto> findByIdAndAreaId(UUID id, UUID areaId);
}