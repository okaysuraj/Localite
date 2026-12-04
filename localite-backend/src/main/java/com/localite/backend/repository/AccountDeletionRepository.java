package com.localite.backend.repository;
import com.localite.backend.model.AccountDeletion;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.*;
public interface AccountDeletionRepository extends JpaRepository<AccountDeletion,Long> {
    @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from AccountDeletion d where d.status in ('PENDING','PROCESSING') and d.nextAttempt <= :now order by d.id")
    List<AccountDeletion> ready(@org.springframework.data.repository.query.Param("now") Instant now,org.springframework.data.domain.Pageable page);
}
