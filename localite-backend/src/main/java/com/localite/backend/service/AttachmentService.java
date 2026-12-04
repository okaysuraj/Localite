package com.localite.backend.service;
import com.localite.backend.model.StoredMedia;
import com.localite.backend.repository.StoredMediaRepository;
import java.net.URI;
import org.springframework.stereotype.Service;
@Service
public class AttachmentService {
    private final StoredMediaRepository media;
    public AttachmentService(StoredMediaRepository media){this.media=media;}
    public void validate(String type,String metadata,Long owner,Long recipient,Long eventId){
        if("TEXT".equals(type))return;
        if("LOCATION".equals(type)){
            if(metadata==null || !metadata.matches("-?\\d{1,3}(\\.\\d+)?,[-]?\\d{1,3}(\\.\\d+)?"))throw new IllegalArgumentException("Invalid location.");
            String[] parts=metadata.split(",");double lat=Double.parseDouble(parts[0]),lng=Double.parseDouble(parts[1]);
            if(Math.abs(lat)>90 || Math.abs(lng)>180)throw new IllegalArgumentException("Invalid location.");return;
        }
        if(metadata==null || metadata.length()>2048)throw new IllegalArgumentException("Invalid attachment.");
        String path;
        try{path=URI.create(metadata).getPath();}catch(Exception error){throw new IllegalArgumentException("Invalid attachment.");}
        if(!path.matches("/api/media/[a-f0-9-]{36}"))throw new IllegalArgumentException("Upload this attachment to Localite first.");
        StoredMedia file=media.findById(path.substring(path.lastIndexOf('/')+1)).orElseThrow(()->new IllegalArgumentException("Attachment not found."));
        if(!metadata.equals(file.getUrl()))throw new IllegalArgumentException("Invalid attachment URL.");
        if(!file.getOwner().getId().equals(owner))throw new IllegalArgumentException("This is not your upload.");
        if(eventId!=null){
            if(file.getEvent()==null || !file.getEvent().getId().equals(eventId))throw new IllegalArgumentException("Attachment belongs to another event.");
        }else if(file.getRecipient()==null || !file.getRecipient().getId().equals(recipient))throw new IllegalArgumentException("Attachment belongs to another conversation.");
        if("VOICE".equals(type) != file.getContentType().startsWith("audio/"))throw new IllegalArgumentException("Attachment type does not match.");
    }
}
