package com.localite.backend.repository;
import com.localite.backend.model.DeviceInstallation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface DeviceInstallationRepository extends JpaRepository<DeviceInstallation,Long> {
    Optional<DeviceInstallation> findByToken(String token);
    List<DeviceInstallation> findByUserId(Long id);
}
