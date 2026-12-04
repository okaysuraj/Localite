package com.localite.backend.repository;
import com.localite.backend.model.SafetyContact;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface SafetyContactRepository extends JpaRepository<SafetyContact,Long> {
    List<SafetyContact> findByOwnerId(Long id);
    Optional<SafetyContact> findByOwnerIdAndMemberId(Long owner,Long member);
    boolean existsByOwnerIdAndMemberId(Long owner,Long member);
}
