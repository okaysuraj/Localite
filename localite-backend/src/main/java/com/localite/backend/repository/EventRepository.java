package com.localite.backend.repository;

import com.localite.backend.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> findLockedById(@Param("id") Long id);
    List<Event> findByImageUrl(String imageUrl);
    List<Event> findByCategory(String category);
    List<Event> findByHostId(Long hostId);

    @Query("SELECT DISTINCT e.category FROM Event e WHERE e.category IS NOT NULL")
    List<String> findDistinctCategories();

    @Query(value = "SELECT * FROM event e WHERE e.latitude IS NOT NULL AND e.longitude IS NOT NULL AND (6371 * acos(GREATEST(-1.0, LEAST(1.0, cos(radians(:lat)) * cos(radians(e.latitude)) * cos(radians(e.longitude) - radians(:lng)) + sin(radians(:lat)) * sin(radians(e.latitude)))))) < :radius", nativeQuery = true)
    List<Event> findWithinRadius(@Param("lat") Double lat, @Param("lng") Double lng, @Param("radius") Double radius);
}
