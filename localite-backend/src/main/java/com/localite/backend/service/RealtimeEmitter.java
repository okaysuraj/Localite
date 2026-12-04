package com.localite.backend.service;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.*;
@Service
public class RealtimeEmitter {
    private final SimpMessagingTemplate template;
    private static final org.slf4j.Logger log=org.slf4j.LoggerFactory.getLogger(RealtimeEmitter.class);
    public RealtimeEmitter(SimpMessagingTemplate template){this.template=template;}
    private void dispatch(Runnable operation){
        Runnable safe=()->{try{operation.run();}catch(Exception error){log.warn("A realtime update could not be delivered; stored history remains available.");}};
        if(TransactionSynchronizationManager.isActualTransactionActive())
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){@Override public void afterCommit(){safe.run();}});
        else safe.run();
    }
    public void convertAndSend(String destination,Object data){dispatch(()->template.convertAndSend(destination,data));}
    public void convertAndSendToUser(String user,String destination,Object data){dispatch(()->template.convertAndSendToUser(user,destination,data));}
}
