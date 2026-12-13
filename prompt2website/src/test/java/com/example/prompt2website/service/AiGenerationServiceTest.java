package com.example.prompt2website.service;

import com.example.prompt2website.dto.ProjectRequestDTO;
import com.example.prompt2website.auth.AppUser;
import com.example.prompt2website.controller.ApiExceptionHandler;
import com.example.prompt2website.controller.ProjectController;
import com.example.prompt2website.dto.ProjectResponseDTO;
import com.example.prompt2website.model.Project;
import com.example.prompt2website.repository.GeneratedFileRepository;
import com.example.prompt2website.repository.ProjectRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.core.Authentication;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.server.ResponseStatusException;

import java.net.SocketTimeoutException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.anyString;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class AiGenerationServiceTest {
    private static final String API_URL = "https://api.openai.com/v1/chat/completions";

    private AiGenerationService service;
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        service = new AiGenerationService();
        ReflectionTestUtils.setField(service, "apiKey", "unit-test-token");
        ReflectionTestUtils.setField(service, "apiUrl", API_URL);
        ReflectionTestUtils.setField(service, "model", "gpt-6-luna");
        server = MockRestServiceServer.bindTo(
            (org.springframework.web.client.RestTemplate) ReflectionTestUtils.getField(service, "restTemplate")
        ).build();
    }

    @Test
    void missingApiKeyReturnsSafeServiceUnavailableError() {
        ReflectionTestUtils.setField(service, "apiKey", "");

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        assertTrue(exception.getReason().contains("OPENAI_API_KEY"));
        assertTrue(!exception.getReason().contains("Generated Project"));
    }

    @Test
    void sendsPromptAndSelectedStackAndReturnsValidatedGeneratedFiles() throws Exception {
        String plan = new ObjectMapper().writeValueAsString(Map.of(
            "projectName", "Task manager",
            "files", List.of(Map.of(
                "path", "frontend/src/main.ts",
                "language", "typescript",
                "content", "export const app = true;"
            )),
            "previewHtml", "<!doctype html><html><body>Task manager</body></html>"
        ));
        server.expect(requestTo(API_URL))
            .andExpect(method(HttpMethod.POST))
            .andExpect(content().string(org.hamcrest.Matchers.allOf(
                org.hamcrest.Matchers.containsString("Build a task manager"),
                org.hamcrest.Matchers.containsString("Vue.js"),
                org.hamcrest.Matchers.containsString("Django"),
                org.hamcrest.Matchers.containsString("MongoDB"),
                org.hamcrest.Matchers.containsString("\"model\":\"gpt-6-luna\""),
                org.hamcrest.Matchers.containsString("\"reasoning_effort\":\"low\""),
                org.hamcrest.Matchers.containsString("\"max_completion_tokens\":12000"),
                org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("Website color palette:"))
            )))
            .andRespond(withSuccess(providerResponse(plan), MediaType.APPLICATION_JSON));

        ProjectRequestDTO request = request();
        request.setFrontend("Vue.js");
        request.setBackend("Django");
        request.setDatabase("MongoDB");

        String result = service.generateProjectPlan(request);

        assertEquals(plan, result);
        server.verify();
    }

    @Test
    void generatesReactNodeMongoStackWithMongoDocumentSchemaAndNoSqlSchema() throws Exception {
        String plan = new ObjectMapper().writeValueAsString(Map.of(
            "projectName", "Issue tracker",
            "databaseSchema", "issues: { title: string, status: string }; index status",
            "files", List.of(Map.of(
                "path", "frontend/src/App.jsx",
                "language", "jsx",
                "content", "export default function App() { return <main>Issues</main>; }"
            ), Map.of(
                "path", "backend/src/server.js",
                "language", "javascript",
                "content", "const { MongoClient } = require('mongodb'); app.listen(3000);"
            )),
            "previewHtml", "<!doctype html><html><body>Issue tracker</body></html>"
        ));
        server.expect(requestTo(API_URL))
            .andExpect(content().string(org.hamcrest.Matchers.allOf(
                org.hamcrest.Matchers.containsString("Frontend: React"),
                org.hamcrest.Matchers.containsString("Backend: Node.js"),
                org.hamcrest.Matchers.containsString("Database: MongoDB"),
                org.hamcrest.Matchers.containsString("official Node.js driver"),
                org.hamcrest.Matchers.containsString("never output SQL or databaseSchemaSql"),
                org.hamcrest.Matchers.containsString("\"max_completion_tokens\":24000")
            )))
            .andRespond(withSuccess(providerResponse(plan), MediaType.APPLICATION_JSON));

        ProjectRequestDTO request = request();
        request.setFrontend("React");
        request.setBackend("Node.js");
        request.setDatabase("MongoDB");

        String result = service.generateProjectPlan(request);
        assertEquals(plan, result);
        JsonNode generated = new ObjectMapper().readTree(result);
        assertTrue(generated.path("files").get(0).path("path").asText().endsWith("App.jsx"));
        assertTrue(generated.path("databaseSchema").isTextual());
        assertTrue(!generated.has("databaseSchemaSql"));
        server.verify();
    }

    @Test
    void addsNamedPaletteColorsToTheGenerationPromptAndKeepsTheProviderPreview() throws Exception {
        String plan = new ObjectMapper().writeValueAsString(Map.of(
            "files", List.of(Map.of(
                "path", "src/App.jsx",
                "language", "jsx",
                "content", "export default function App() { return <main>Ocean</main>; }"
            )),
            "previewHtml", "<!doctype html><html><body style=\"background:#CFFAFE;color:#075985\">Ocean</body></html>"
        ));
        server.expect(requestTo(API_URL))
            .andExpect(content().string(org.hamcrest.Matchers.allOf(
                org.hamcrest.Matchers.containsString("Website color palette: Ocean"),
                org.hamcrest.Matchers.containsString("primary #075985"),
                org.hamcrest.Matchers.containsString("secondary #CFFAFE"),
                org.hamcrest.Matchers.containsString("accent #F59E0B"),
                org.hamcrest.Matchers.containsString("previewHtml")
            )))
            .andRespond(withSuccess(providerResponse(plan), MediaType.APPLICATION_JSON));

        ProjectRequestDTO request = request();
        ProjectRequestDTO.ColorPaletteDTO palette = new ProjectRequestDTO.ColorPaletteDTO();
        palette.setName("Ocean");
        request.setColorPalette(palette);

        String result = service.generateProjectPlan(request);

        assertEquals(plan, result);
        assertTrue(result.contains("#075985"));
        assertTrue(result.contains("#CFFAFE"));
        server.verify();
    }

    @Test
    void includesValidatedCustomColorsInTheGenerationPrompt() throws Exception {
        server.expect(requestTo(API_URL))
            .andExpect(content().string(org.hamcrest.Matchers.allOf(
                org.hamcrest.Matchers.containsString("Website color palette: Custom"),
                org.hamcrest.Matchers.containsString("primary #123456"),
                org.hamcrest.Matchers.containsString("secondary #ABCDEF"),
                org.hamcrest.Matchers.containsString("accent #987654")
            )))
            .andRespond(withSuccess(providerResponse(validPlan()), MediaType.APPLICATION_JSON));

        ProjectRequestDTO request = request();
        ProjectRequestDTO.ColorPaletteDTO palette = new ProjectRequestDTO.ColorPaletteDTO();
        palette.setName("Custom");
        palette.setPrimary("#123456");
        palette.setSecondary("#ABCDEF");
        palette.setAccent("#987654");
        request.setColorPalette(palette);

        service.generateProjectPlan(request);
        server.verify();
    }

    @Test
    void rejectsMalformedCustomPaletteColorsBeforeCallingProvider() {
        ProjectRequestDTO request = request();
        ProjectRequestDTO.ColorPaletteDTO palette = new ProjectRequestDTO.ColorPaletteDTO();
        palette.setName("Custom");
        palette.setPrimary("#12345");
        palette.setSecondary("#ABCDEF");
        palette.setAccent("#987654");
        request.setColorPalette(palette);

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertTrue(exception.getReason().contains("#RRGGBB"));
        server.verify();
    }

    @Test
    void rejectsUnsupportedStackValuesBeforeCallingProvider() {
        ProjectRequestDTO request = request();
        request.setFrontend("Svelte");

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertTrue(exception.getReason().contains("Frontend technology is unsupported"));
        server.verify();
    }

    @Test
    void mapsInvalidCredentialsAndRateLimitsToActionableErrors() {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        ResponseStatusException credentialsError = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, credentialsError.getStatusCode());
        assertTrue(credentialsError.getReason().contains("OPENAI_API_KEY"));
        server.verify();

        server.reset();
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, "15"));

        ResponseStatusException rateLimitError = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, rateLimitError.getStatusCode());
        assertTrue(rateLimitError.getReason().contains("did not identify the cause"));
        assertTrue(rateLimitError.getReason().contains("at least 15 seconds"));
        server.verify();
    }

    @Test
    void identifiesInvalidModelAndEndpointWithoutExposingProviderResponseBody() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.NOT_FOUND)
                .body(providerError("invalid_request_error", "model_not_found", "private provider detail"))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        assertTrue(exception.getReason().contains("OPENAI_MODEL"));
        assertTrue(!exception.getReason().contains("private provider detail"));
        server.verify();
    }

    @Test
    void preservesProviderBadRequestStatusWithSafeActionableMessage() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.BAD_REQUEST)
                .body(providerError("invalid_request_error", "unsupported_value", "private detail"))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertTrue(exception.getReason().contains("supported parameters"));
        assertTrue(!exception.getReason().contains("private detail"));
        server.verify();
    }

    @Test
    void preservesProviderServerFailureStatusWithoutExposingRawResponse() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE)
                .body(providerError("server_error", "upstream_error", "private provider detail"))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        assertTrue(exception.getReason().contains("HTTP 503"));
        assertTrue(!exception.getReason().contains("private provider detail"));
        server.verify();
    }

    @Test
    void preservesProviderBadGatewayStatusWithoutExposingRawResponse() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.BAD_GATEWAY)
                .body(providerError("server_error", "upstream_error", "private provider detail"))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        assertTrue(exception.getReason().contains("HTTP 502"));
        assertTrue(!exception.getReason().contains("private provider detail"));
        server.verify();
    }

    @Test
    void retriesRecognizedRateLimitAfterProviderRetryAfterAndReturnsSuccess() throws Exception {
        String plan = validPlan();
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, "0")
                .body(providerError("rate_limit_error", "rate_limit_exceeded", "Requests per minute limit reached."))
                .contentType(MediaType.APPLICATION_JSON));
        server.expect(requestTo(API_URL))
            .andRespond(withSuccess(providerResponse(plan), MediaType.APPLICATION_JSON));

        assertEquals(plan, service.generateProjectPlan(request()));
        server.verify();
    }

    @Test
    void reportsExhaustedQuotaWithoutRetrying() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                .body(providerError("insufficient_quota", "insufficient_quota", "You exceeded your quota."))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exception.getStatusCode());
        assertTrue(exception.getReason().contains("exhausted its quota or billing limit"));
        assertTrue(exception.getReason().contains("waiting or retrying will not restore quota"));
        server.verify();
    }

    @Test
    void honorsLongRetryAfterWithoutRetryingTooSoon() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, "15")
                .body(providerError("rate_limit_error", "rate_limit_exceeded", "Rate limit reached."))
                .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertTrue(exception.getReason().contains("at least 15 seconds"));
        server.verify();
    }

    @Test
    void stopsAfterThreeRateLimitAttempts() throws Exception {
        for (int attempt = 0; attempt < 3; attempt++) {
            server.expect(requestTo(API_URL))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, "0")
                    .body(providerError("rate_limit_error", "rate_limit_exceeded", "Rate limit reached."))
                    .contentType(MediaType.APPLICATION_JSON));
        }

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exception.getStatusCode());
        assertTrue(exception.getReason().contains("Automatic retries were stopped"));
        server.verify();
    }

    @Test
    void reportsProviderTimeoutAndEmptyOrMalformedResponses() throws Exception {
        server.expect(requestTo(API_URL))
            .andRespond(request -> {
                throw new ResourceAccessException("request timed out", new SocketTimeoutException());
            });

        ResponseStatusException timeoutError = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.GATEWAY_TIMEOUT, timeoutError.getStatusCode());
        assertTrue(timeoutError.getReason().contains("Timed out"));

        server.reset();
        server.expect(requestTo(API_URL))
            .andRespond(withSuccess(providerResponse(""), MediaType.APPLICATION_JSON));
        ResponseStatusException emptyError = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.BAD_GATEWAY, emptyError.getStatusCode());

        server.reset();
        server.expect(requestTo(API_URL))
            .andRespond(withSuccess(providerResponse("{"), MediaType.APPLICATION_JSON));
        ResponseStatusException malformedError = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.BAD_GATEWAY, malformedError.getStatusCode());

        server.reset();
        server.expect(requestTo(API_URL))
            .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        ResponseStatusException missingChoice = assertThrows(
            ResponseStatusException.class,
            () -> service.generateProjectPlan(request())
        );
        assertEquals(HttpStatus.BAD_GATEWAY, missingChoice.getStatusCode());
    }

    @Test
    void doesNotReturnAProjectSilentlyTruncatedAtTheOutputLimit() throws Exception {
        ProjectRepository projects = mock(ProjectRepository.class);
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        when(projects.findByOwner_IdAndIdempotencyKey(17L, "985d5878-7648-4fa5-a9ae-c291a550ec50"))
            .thenReturn(Optional.empty());
        when(projects.saveAndFlush(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            project.setId(42L);
            return project;
        });

        ProjectRequestDTO mernRequest = request();
        mernRequest.setFrontend("React");
        mernRequest.setBackend("Node.js");
        mernRequest.setDatabase("MongoDB");

        server.expect(requestTo(API_URL))
            .andExpect(content().string(org.hamcrest.Matchers.containsString("\"max_completion_tokens\":24000")))
            .andRespond(withSuccess(new ObjectMapper().writeValueAsString(Map.of(
                "choices", List.of(Map.of(
                    "finish_reason", "length",
                    "message", Map.of("content", "{}")
                ))
            )), MediaType.APPLICATION_JSON));

        ProjectService projectService = new ProjectService(
            projects,
            mock(GeneratedFileRepository.class),
            service
        );
        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> projectService.createProject(
                mernRequest,
                owner,
                "985d5878-7648-4fa5-a9ae-c291a550ec50"
            )
        );

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        assertTrue(exception.getReason().contains("Your full requirements were sent"));
        assertTrue(exception.getReason().contains("response exceeded the configured output limit"));
        verify(projects).delete(any(Project.class));
        verify(projects, never()).save(any(Project.class));
        server.verify();
    }

    @Test
    void projectGenerationReturnsActionableStatusReasonInsteadOfGenericSpringError() throws Exception {
        String providerMessage = "The AI provider API project has exhausted its quota or billing limit.";
        ProjectService projectService = mock(ProjectService.class);
        AppUser owner = mock(AppUser.class);
        Authentication authentication = mock(Authentication.class);
        when(authentication.getPrincipal()).thenReturn(owner);
        when(projectService.createProject(any(), any(), anyString())).thenThrow(new ResponseStatusException(
            HttpStatus.TOO_MANY_REQUESTS,
            providerMessage
        ));
        MockMvc mockMvc = standaloneSetup(new ProjectController(projectService))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();

        mockMvc.perform(post("/api/projects/generate")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .content("""
                    {
                      "title": "Task manager",
                      "prompt": "Build a task manager",
                      "frontend": "Angular",
                      "backend": "Spring Boot",
                      "database": "MySQL"
                    }
                    """)
                .principal(authentication))
            .andExpect(status().isTooManyRequests())
            .andExpect(jsonPath("$.status").value(429))
            .andExpect(jsonPath("$.message").value(providerMessage));
    }

    @Test
    void createsOneOwnedProjectAndCallsTheProviderOnce() {
        ProjectRepository projects = mock(ProjectRepository.class);
        GeneratedFileRepository files = mock(GeneratedFileRepository.class);
        AiGenerationService provider = mock(AiGenerationService.class);
        ProjectService projectService = new ProjectService(projects, files, provider);
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        when(projects.findByOwner_IdAndIdempotencyKey(17L, "985d5878-7648-4fa5-a9ae-c291a550ec50"))
            .thenReturn(Optional.empty());
        when(projects.saveAndFlush(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            project.setId(42L);
            return project;
        });
        when(projects.save(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(provider.generateProjectPlan(any())).thenReturn("{\"files\":[]}");

        ProjectResponseDTO response = projectService.createProject(
            request(),
            owner,
            "985d5878-7648-4fa5-a9ae-c291a550ec50"
        );

        assertEquals(42L, response.getId());
        assertEquals("GENERATED", response.getStatus());
        verify(projects, times(1)).saveAndFlush(any(Project.class));
        verify(projects, times(1)).save(any(Project.class));
        verify(provider, times(1)).generateProjectPlan(any());
    }

    @Test
    void generatesAndPersistsProjectWithTheSelectedFrontendBackendAndDatabase() throws Exception {
        ProjectRepository projects = mock(ProjectRepository.class);
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        when(projects.findByOwner_IdAndIdempotencyKey(17L, "985d5878-7648-4fa5-a9ae-c291a550ec50"))
            .thenReturn(Optional.empty());
        when(projects.saveAndFlush(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            project.setId(42L);
            return project;
        });
        when(projects.save(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectRequestDTO selectedStackRequest = request();
        selectedStackRequest.setFrontend("React");
        selectedStackRequest.setBackend("Node.js");
        selectedStackRequest.setDatabase("MongoDB");
        ProjectRequestDTO.ColorPaletteDTO palette = new ProjectRequestDTO.ColorPaletteDTO();
        palette.setName("Ocean");
        selectedStackRequest.setColorPalette(palette);

        String plan = new ObjectMapper().writeValueAsString(Map.of(
            "projectName", "Issue tracker",
            "databaseSchema", "issues: { title: string, status: string }; index status",
            "files", List.of(
                Map.of(
                    "path", "frontend/src/App.jsx",
                    "language", "jsx",
                    "content", "export default function App() { return <main>Issues</main>; }"
                ),
                Map.of(
                    "path", "backend/src/server.js",
                    "language", "javascript",
                    "content", "const { MongoClient } = require('mongodb'); app.listen(3000);"
                )
            ),
            "previewHtml", "<!doctype html><html><body style=\"background:#CFFAFE;color:#075985\">Issue tracker</body></html>"
        ));
        server.expect(requestTo(API_URL))
            .andExpect(content().string(org.hamcrest.Matchers.allOf(
                org.hamcrest.Matchers.containsString("Frontend: React"),
                org.hamcrest.Matchers.containsString("Backend: Node.js"),
                org.hamcrest.Matchers.containsString("Database: MongoDB"),
                org.hamcrest.Matchers.containsString("Website color palette: Ocean")
            )))
            .andRespond(withSuccess(providerResponse(plan), MediaType.APPLICATION_JSON));

        ProjectService projectService = new ProjectService(
            projects,
            mock(GeneratedFileRepository.class),
            service
        );

        ProjectResponseDTO response = projectService.createProject(
            selectedStackRequest,
            owner,
            "985d5878-7648-4fa5-a9ae-c291a550ec50"
        );

        assertEquals(42L, response.getId());
        assertEquals("GENERATED", response.getStatus());
        assertEquals("React", response.getFrontend());
        assertEquals("Node.js", response.getBackend());
        assertEquals("MongoDB", response.getDatabase());
        assertEquals(plan, response.getGeneratedPlan());

        org.mockito.ArgumentCaptor<Project> persistedProject =
            org.mockito.ArgumentCaptor.forClass(Project.class);
        verify(projects).save(persistedProject.capture());
        assertEquals("React", persistedProject.getValue().getFrontend());
        assertEquals("Node.js", persistedProject.getValue().getBackend());
        assertEquals("MongoDB", persistedProject.getValue().getDatabaseType());
        assertEquals("GENERATED", persistedProject.getValue().getStatus());
        assertEquals(plan, persistedProject.getValue().getGeneratedPlan());
        server.verify();
    }

    @Test
    void repeatedIdempotencyKeyReturnsExistingProjectWithoutAnotherProviderCall() {
        ProjectRepository projects = mock(ProjectRepository.class);
        AiGenerationService provider = mock(AiGenerationService.class);
        ProjectService projectService = new ProjectService(
            projects,
            mock(GeneratedFileRepository.class),
            provider
        );
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        Project existing = savedProject(42L, "Book tracker", "GENERATED");
        when(projects.findByOwner_IdAndIdempotencyKey(17L, "985d5878-7648-4fa5-a9ae-c291a550ec50"))
            .thenReturn(Optional.of(existing));

        ProjectResponseDTO response = projectService.createProject(
            request(),
            owner,
            "985d5878-7648-4fa5-a9ae-c291a550ec50"
        );

        assertEquals(42L, response.getId());
        verify(projects, never()).saveAndFlush(any(Project.class));
        verify(provider, never()).generateProjectPlan(any());
    }

    @Test
    void removesReservationWhenProviderGenerationFails() {
        ProjectRepository projects = mock(ProjectRepository.class);
        AiGenerationService provider = mock(AiGenerationService.class);
        ProjectService projectService = new ProjectService(
            projects,
            mock(GeneratedFileRepository.class),
            provider
        );
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        when(projects.findByOwner_IdAndIdempotencyKey(17L, "985d5878-7648-4fa5-a9ae-c291a550ec50"))
            .thenReturn(Optional.empty());
        when(projects.saveAndFlush(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            project.setId(42L);
            return project;
        });
        RuntimeException failure = new RuntimeException("provider unavailable");
        when(provider.generateProjectPlan(any())).thenThrow(failure);

        RuntimeException thrown = assertThrows(
            RuntimeException.class,
            () -> projectService.createProject(
                request(),
                owner,
                "985d5878-7648-4fa5-a9ae-c291a550ec50"
            )
        );

        assertEquals(failure, thrown);
        verify(projects).delete(any(Project.class));
        verify(projects, never()).save(any(Project.class));
    }

    @Test
    void historyIsScopedToTheAuthenticatedOwnerAndKeepsSameTitleProjectsById() {
        ProjectRepository projects = mock(ProjectRepository.class);
        ProjectService projectService = new ProjectService(
            projects,
            mock(GeneratedFileRepository.class),
            mock(AiGenerationService.class)
        );
        AppUser owner = mock(AppUser.class);
        when(owner.getId()).thenReturn(17L);
        when(projects.findAllByOwner_IdAndStatusOrderByCreatedAtDesc(17L, "GENERATED"))
            .thenReturn(List.of(
                savedProject(42L, "Job Portal", "GENERATED"),
                savedProject(43L, "Job Portal", "GENERATED")
            ));

        List<ProjectResponseDTO> result = projectService.getAllProjects(owner);

        assertEquals(2, result.size());
        assertEquals(42L, result.get(0).getId());
        assertEquals(43L, result.get(1).getId());
        assertEquals("Job Portal", result.get(0).getTitle());
        assertEquals("Job Portal", result.get(1).getTitle());
        verify(projects).findAllByOwner_IdAndStatusOrderByCreatedAtDesc(17L, "GENERATED");
    }

    private Project savedProject(Long id, String title, String status) {
        Project project = new Project();
        project.setId(id);
        project.setTitle(title);
        project.setPrompt("A prompt");
        project.setFrontend("Angular");
        project.setBackend("Spring Boot");
        project.setDatabaseType("MySQL");
        project.setStatus(status);
        return project;
    }

    private ProjectRequestDTO request() {
        ProjectRequestDTO request = new ProjectRequestDTO();
        request.setTitle("Task manager");
        request.setPrompt("Build a task manager");
        request.setFrontend("Angular");
        request.setBackend("Spring Boot");
        request.setDatabase("MySQL");
        return request;
    }

    private String providerResponse(String content) throws Exception {
        return new ObjectMapper().writeValueAsString(Map.of(
            "choices", List.of(Map.of(
                "message", Map.of("content", content)
            ))
        ));
    }

    private String validPlan() throws Exception {
        return new ObjectMapper().writeValueAsString(Map.of(
            "projectName", "Task manager",
            "files", List.of(Map.of(
                "path", "frontend/src/main.ts",
                "language", "typescript",
                "content", "export const app = true;"
            )),
            "previewHtml", "<!doctype html><html><body>Task manager</body></html>"
        ));
    }

    private String providerError(String type, String code, String message) throws Exception {
        return new ObjectMapper().writeValueAsString(Map.of(
            "error", Map.of("type", type, "code", code, "message", message)
        ));
    }
}
