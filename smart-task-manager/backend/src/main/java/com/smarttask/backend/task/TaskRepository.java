package com.smarttask.backend.task;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findAllByUserUsernameOrderByUpdatedAtDesc(String username);
    Optional<Task> findByIdAndUserUsername(Long id, String username);
}

