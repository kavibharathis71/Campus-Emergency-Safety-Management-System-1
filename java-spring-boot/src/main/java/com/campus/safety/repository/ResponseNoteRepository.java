package com.campus.safety.repository;

import com.campus.safety.model.ResponseNote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ResponseNoteRepository extends JpaRepository<ResponseNote, Long> {
    List<ResponseNote> findByEmergencyIdOrderByCreatedAtAsc(Long emergencyId);
}
