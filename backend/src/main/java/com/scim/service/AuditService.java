package com.scim.service;

import com.scim.model.AuditLog;
import com.scim.repo.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository repo;

    public void log(String user, String action, String details) {
        String text = details == null ? "" : details;
        AuditLog a = new AuditLog();
        a.setUsername(user);
        a.setAction(action);
        a.setDetails(text.length() > 490 ? text.substring(0, 490) : text);
        a.setCreatedAt(LocalDateTime.now());
        repo.save(a);
    }

    /** The 100 most recent actions, newest first. */
    public List<AuditLog> recent() {
        return repo.findTop100ByOrderByIdDesc();
    }
}
