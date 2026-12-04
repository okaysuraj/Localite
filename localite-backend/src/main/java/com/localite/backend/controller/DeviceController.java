package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.time.Instant;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/devices")
public class DeviceController {
    private final DeviceInstallationRepository devices;private final PushDeliveryRepository deliveries;private final AccessService access;
    public DeviceController(DeviceInstallationRepository devices,PushDeliveryRepository deliveries,AccessService access){
        this.devices=devices;this.deliveries=deliveries;this.access=access;
    }
    public record Registration(String token,String platform){}
    @PostMapping @Transactional
    public Map<String,Object> register(@RequestBody Registration body,Principal principal) {
        User user=access.actor(principal);
        if(!"android".equals(body.platform()) || body.token()==null || body.token().length()<50 || body.token().length()>1024)
            throw new IllegalArgumentException("A valid Android notification token is required.");
        DeviceInstallation device=devices.findByToken(body.token()).orElseGet(DeviceInstallation::new);
        if(device.getId()!=null && !device.getUser().getId().equals(user.getId())) deliveries.deleteByDeviceId(device.getId());
        device.setUser(user);device.setToken(body.token());device.setUpdatedAt(Instant.now());devices.save(device);
        return Map.of("registered",true);
    }
    @DeleteMapping @Transactional
    public Map<String,Object> unregister(@RequestBody Registration body,Principal principal){
        User user=access.actor(principal);
        devices.findByToken(body.token()).filter(d->d.getUser().getId().equals(user.getId())).ifPresent(device->{
            deliveries.deleteByDeviceId(device.getId());devices.delete(device);
        });
        return Map.of("registered",false);
    }
}
