package com.localite.backend.config;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import com.localite.backend.service.AccessService;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.socket.config.annotation.*;
import java.util.List;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final AccessService access;
    private record Session(java.security.Principal principal,long expires){}
    private final java.util.concurrent.ConcurrentHashMap<String,Session> sessions=new java.util.concurrent.ConcurrentHashMap<>();
    @org.springframework.context.event.EventListener
    public void disconnected(org.springframework.web.socket.messaging.SessionDisconnectEvent event){sessions.remove(event.getSessionId());}
    public WebSocketConfig(AccessService access) { this.access=access; }
    @Override public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic","/queue");
        config.setApplicationDestinationPrefixes("/app"); config.setUserDestinationPrefix("/user");
    }
    @Override public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws","/api/ws").setAllowedOriginPatterns("*").withSockJS();
        registry.addEndpoint("/ws","/api/ws").setAllowedOriginPatterns("*");
    }
    @Override public void configureWebSocketTransport(WebSocketTransportRegistration registry) {
        registry.setMessageSizeLimit(65536).setSendBufferSizeLimit(262144).setSendTimeLimit(15000);
    }
    @Override public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor headers=MessageHeaderAccessor.getAccessor(message,StompHeaderAccessor.class);
                if(headers==null || headers.getCommand()==null) return message;
                if(headers.getCommand()==StompCommand.CONNECT) {
                    String bearer=headers.getFirstNativeHeader("Authorization");
                    if(bearer==null || !bearer.startsWith("Bearer ")) throw new MessagingException("Sign in to connect.");
                    try {
                        FirebaseToken token=FirebaseAuth.getInstance().verifyIdToken(bearer.substring(7),true);
                        if(!Boolean.TRUE.equals(token.getClaims().get("email_verified"))) throw new MessagingException("Verify your email.");
                        var auth=new UsernamePasswordAuthenticationToken(token.getUid(),null,List.of());
                        access.actor(auth); headers.setUser(auth);
                        if(headers.getSessionId()!=null)sessions.put(headers.getSessionId(),new Session(auth,((Number)token.getClaims().get("exp")).longValue()));
                    } catch(Exception error) { throw new MessagingException("Your session could not be verified."); }
                }
                if(headers.getCommand()==StompCommand.SUBSCRIBE) {
                    access.actor(headers.getUser());
                    String destination=headers.getDestination();
                    if(destination==null) throw new MessagingException("Missing destination.");
                    if(destination.equals("/user/queue/messages") || destination.equals("/user/queue/notifications")) return message;
                    if(destination.matches("/topic/events/\\d+")) {
                        access.participant(Long.valueOf(destination.substring(destination.lastIndexOf('/')+1)),headers.getUser()); return message;
                    }
                    if(destination.matches("/topic/event/\\d+/location")) {
                        access.participant(Long.valueOf(destination.split("/")[3]),headers.getUser()); return message;
                    }
                    throw new MessagingException("This subscription is not permitted.");
                }
                if(headers.getCommand()==StompCommand.SEND) {
                    access.actor(headers.getUser());
                    if(headers.getDestination()==null || !headers.getDestination().startsWith("/app/"))
                        throw new MessagingException("Invalid message destination.");
                }
                return message;
            }
        });
    }
    @Override public void configureClientOutboundChannel(ChannelRegistration registration){
        registration.interceptors(new ChannelInterceptor(){
            @Override public Message<?> preSend(Message<?> message,MessageChannel channel){
                var headers=MessageHeaderAccessor.getAccessor(message,org.springframework.messaging.simp.SimpMessageHeaderAccessor.class);
                if(headers==null || headers.getMessageType()!=org.springframework.messaging.simp.SimpMessageType.MESSAGE)return message;
                Session session=sessions.get(headers.getSessionId());
                if(session==null || session.expires()<=java.time.Instant.now().getEpochSecond())return null;
                try{
                    access.actor(session.principal());String destination=headers.getDestination();
                    if(destination!=null && destination.matches("/topic/events/\\d+"))access.participant(Long.valueOf(destination.substring(destination.lastIndexOf('/')+1)),session.principal());
                    if(destination!=null && destination.matches("/topic/event/\\d+/location"))access.participant(Long.valueOf(destination.split("/")[3]),session.principal());
                    return message;
                }catch(Exception denied){return null;}
            }
        });
    }

}
