package org.example.snorojning.photo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.support.StaticListableBeanFactory;

class SnowImageAnalysisServiceTest {

    @Test
    void identifiesSnowAndSendsUploadedImageToModel() {
        ChatModel chatModel = mock(ChatModel.class);
        when(chatModel.call(any(Prompt.class))).thenReturn(response("SNOW"));
        SnowImageAnalysisService service = serviceWith(chatModel);
        byte[] image = {1, 2, 3};

        SnowAnalysisResult result = service.analyze(image, "image/jpeg");

        assertThat(result).isEqualTo(SnowAnalysisResult.completed(true));
        ArgumentCaptor<Prompt> prompt = ArgumentCaptor.forClass(Prompt.class);
        verify(chatModel).call(prompt.capture());
        UserMessage userMessage = prompt.getValue().getUserMessage();
        assertThat(userMessage.getMedia()).hasSize(1);
        assertThat(userMessage.getMedia().getFirst().getMimeType().toString()).isEqualTo("image/jpeg");
        assertThat(userMessage.getMedia().getFirst().getDataAsByteArray()).containsExactly(image);
    }

    @Test
    void identifiesImageWithoutSnow() {
        ChatModel chatModel = mock(ChatModel.class);
        when(chatModel.call(any(Prompt.class))).thenReturn(response("NO_SNOW"));

        SnowAnalysisResult result = serviceWith(chatModel).analyze(new byte[] {1}, "image/png");

        assertThat(result).isEqualTo(SnowAnalysisResult.completed(false));
    }

    @Test
    void reportsWhenNoModelIsConfigured() {
        SnowAnalysisResult result = serviceWith(null).analyze(new byte[] {1}, "image/webp");

        assertThat(result).isEqualTo(SnowAnalysisResult.notConfigured());
    }

    @Test
    void reportsFailureWhenLocalModelCannotBeReached() {
        ChatModel chatModel = mock(ChatModel.class);
        when(chatModel.call(any(Prompt.class))).thenThrow(new RuntimeException("Ollama is unavailable"));

        SnowAnalysisResult result = serviceWith(chatModel).analyze(new byte[] {1}, "image/png");

        assertThat(result).isEqualTo(SnowAnalysisResult.failed());
    }

    @Test
    void rejectsUnrecognizedModelResponse() {
        ChatModel chatModel = mock(ChatModel.class);
        when(chatModel.call(any(Prompt.class))).thenReturn(response("It looks snowy"));

        SnowAnalysisResult result = serviceWith(chatModel).analyze(new byte[] {1}, "image/png");

        assertThat(result).isEqualTo(SnowAnalysisResult.failed());
    }

    private SnowImageAnalysisService serviceWith(ChatModel chatModel) {
        StaticListableBeanFactory beanFactory = new StaticListableBeanFactory();
        if (chatModel != null) {
            beanFactory.addBean("chatModel", chatModel);
        }
        return new SnowImageAnalysisService(beanFactory.getBeanProvider(ChatModel.class));
    }

    private ChatResponse response(String classification) {
        return new ChatResponse(List.of(new Generation(new AssistantMessage(classification))));
    }
}