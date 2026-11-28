package com.campus.safety.service;

import com.campus.safety.model.Announcement;
import com.campus.safety.model.User;
import com.campus.safety.repository.AnnouncementRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AnnouncementService {

    private final AnnouncementRepository announcementRepository;

    public AnnouncementService(AnnouncementRepository announcementRepository) {
        this.announcementRepository = announcementRepository;
    }

    public List<Announcement> findAll() {
        return announcementRepository.findAllByOrderByCreatedAtDesc();
    }

    public Announcement create(String title, String content, String type, String priority, User author) {
        Announcement a = new Announcement();
        a.setTitle(title.trim());
        a.setContent(content.trim());
        a.setAnnouncementType(type);
        a.setPriority(priority);
        a.setAuthor(author);
        a.setAuthorName(author.getFullName());
        a.setPublished(true);
        return announcementRepository.save(a);
    }

    public void delete(Long id) {
        announcementRepository.deleteById(id);
    }
}
