package org.example.snorojning.photo;

import java.util.List;
import java.util.Locale;

import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.content.Media;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;

@Service
public class SnowImageAnalysisService {

    private static final String CLASSIFICATION_PROMPT = """
            Inspect the attached image and determine whether visible snow is present.
            Reply with exactly one token: SNOW if visible snow is present, otherwise NO_SNOW.
            """;

    private final ObjectProvider<ChatModel> chatModels;

    public SnowImageAnalysisService(ObjectProvider<ChatModel> chatModels) {
        this.chatModels = chatModels;
    }

    public SnowAnalysisResult analyze(byte[] image, String contentType) {
        ChatModel chatModel = chatModels.getIfAvailable();
        if (chatModel == null) {
            return SnowAnalysisResult.notConfigured();
        }

        try {
            Media media = Media.builder()
                    .mimeType(MimeTypeUtils.parseMimeType(contentType))
                    .data(image)
                    .build();
            UserMessage message = UserMessage.builder()
                    .text(CLASSIFICATION_PROMPT)
                    .media(List.of(media))
                    .build();
            String classification = chatModel.call(new Prompt(message)).getResult().getOutput().getText();
            if (classification == null) {
                return SnowAnalysisResult.failed();
            }
            return switch (classification.trim().toUpperCase(Locale.ROOT)) {
                case "SNOW" -> SnowAnalysisResult.completed(true);
                case "NO_SNOW" -> SnowAnalysisResult.completed(false);
                default -> SnowAnalysisResult.failed();
            };
        } catch (RuntimeException exception) {
            return SnowAnalysisResult.failed();
        }
    }
}