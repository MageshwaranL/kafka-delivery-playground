package dev.indiedev.delivery.consumer.service;

import dev.indiedev.delivery.consumer.dto.LocationEvent;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.util.concurrent.CompletableFuture;

@Service
public class LocationProducerService {
    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper json;
    private final String topic;

    public LocationProducerService(KafkaTemplate<String, String> kafka, ObjectMapper json, @Value("${kafka.topic.rider-locations}") String topic) {
        this.kafka = kafka;
        this.json = json;
        this.topic = topic;
    }

    public CompletableFuture<SendResult<String, String>> publishToKafka(LocationEvent event) {
        return kafka.send(topic, event.riderId(), json.writeValueAsString(event));
    }
}