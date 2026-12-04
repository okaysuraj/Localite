package com.localite.backend.repository;
import com.localite.backend.model.PushDelivery;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface PushDeliveryRepository extends JpaRepository<PushDelivery,Long> {
    @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PushDelivery p where p.status in ('PENDING','SENDING') and p.nextAttempt <= :now order by p.id")
    List<PushDelivery> ready(@Param("now") Instant now,org.springframework.data.domain.Pageable page);
    void deleteByDeviceId(Long id);
}
