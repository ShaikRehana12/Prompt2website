package com.example.prompt2website.service;

import com.example.prompt2website.dto.ProjectRequestDTO;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.net.SocketTimeoutException;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

@Service
public class AiGenerationService {

    private static final Logger log = LoggerFactory.getLogger(AiGenerationService.class);
    private static final int MAX_PROVIDER_ATTEMPTS = 3;
    private static final int MAX_COMPLETION_TOKENS = 12000;
    private static final int MAX_MERN_COMPLETION_TOKENS = 24000;
    private static final Duration MAX_AUTOMATIC_RETRY_WAIT = Duration.ofSeconds(2);
    private static final Pattern HEX_COLOR = Pattern.compile("^#[0-9a-fA-F]{6}$");
    private static final Set<String> FRONTENDS = Set.of("Angular", "React", "Vue.js");
    private static final Set<String> BACKENDS = Set.of("Spring Boot", "Node.js", "Django");
    private static final Set<String> DATABASES = Set.of("MySQL", "H2 Database", "MongoDB");
    private static final Map<String, PaletteColors> COLOR_PALETTES = Map.of(
        "Default", new PaletteColors("#1649A6", "#E8F0FF", "#F2A900"),
        "Ocean", new PaletteColors("#075985", "#CFFAFE", "#F59E0B"),
        "Forest", new PaletteColors("#166534", "#DCFCE7", "#D97706"),
        "Sunset", new PaletteColors("#9F1239", "#FFE4E6", "#F97316"),
        "Monochrome", new PaletteColors("#111827", "#E5E7EB", "#6B7280")
    );

    @Value("${openai.api.key:}")
    private String apiKey;

    @Value("${openai.api.url:https://api.openai.com/v1/chat/completions}")
    private String apiUrl;

    @Value("${openai.model:gpt-6-luna}")
    private String model;

    private final ObjectMapper mapper = new ObjectMapper();
    private final RestTemplate restTemplate;

    public AiGenerationService() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(15000);
        factory.setReadTimeout(90000);
        this.restTemplate = new RestTemplate(factory);
    }

    public String generateProjectPlan(ProjectRequestDTO request) {
        if (request == null || request.getPrompt() == null || request.getPrompt().isBlank()) {
            throw new IllegalArgumentException("Prompt is required");
        }

        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Project generation is unavailable because OPENAI_API_KEY is not configured."
            );
        }

        validateStack("Frontend", request.getFrontend(), FRONTENDS);
        validateStack("Backend", request.getBackend(), BACKENDS);
        validateStack("Database", request.getDatabase(), DATABASES);

        String systemPrompt = """
            You are a senior full-stack software architect. Generate a concise, runnable starter application
            that satisfies every user requirement. Never omit or rewrite requirements to fit the response.
            Return only valid JSON with: projectName, description, modules, features, fileStructure, apis,
            entities, databaseSchemaSql, databaseSchema, files, previewHtml. Each file must have path, language
            and complete content. Include 6-8 focused files spanning the selected frontend and backend, plus
            stack-appropriate configuration and database schema. Match paths, languages, imports, startup scripts,
            API contracts and persistence code exactly to the selected stack.
            For React, use JSX/TSX components and valid package.json scripts. For Node.js, use a runnable Express
            JavaScript server and package.json scripts. For MongoDB, use the official Node.js driver, provide a
            document shape and useful indexes in databaseSchema, and never output SQL or databaseSchemaSql.
            When a website color palette is supplied, use its exact primary, secondary, and accent colors in
            generated files and previewHtml, maintaining readable contrast. This affects the generated website,
            not the Prompt2Website dashboard theme.
            MySQL and H2 must use SQL in databaseSchemaSql. Never mix frameworks, languages, or database syntax.
            Keep implementations concise without boilerplate. The previewHtml must be a complete self-contained
            HTML document with inline CSS and vanilla JavaScript, realistic prompt-specific content and working
            interactions. Return the entire JSON response; do not intentionally truncate it.
            """;

        String frontend = request.getFrontend();
        String backend = request.getBackend();
        String database = request.getDatabase();

        String userPrompt = "Generate a full-stack application for:\n"
                + "- Requirement: " + request.getPrompt() + "\n"
                + "- Frontend: " + frontend + "\n"
                + "- Backend: " + backend + "\n"
                + "- Database: " + database;
        String paletteInstruction = paletteInstruction(request.getColorPalette());
        if (!paletteInstruction.isEmpty()) {
            userPrompt += "\n- " + paletteInstruction;
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey.trim());

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)
            ));
            body.put("response_format", Map.of("type", "json_object"));
            if (model.toLowerCase().startsWith("gpt-6")) {
                body.put("reasoning_effort", "low");
            } else {
                body.put("temperature", 0.5);
            }
            body.put("max_completion_tokens", isMernStack(request)
                ? MAX_MERN_COMPLETION_TOKENS
                : MAX_COMPLETION_TOKENS);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

            ResponseEntity<String> response = requestWithBoundedRetries(entity);

            if (response.getBody() == null) {
                throw invalidProviderResponse();
            }

            JsonNode root = mapper.readTree(response.getBody());
            if (root == null || !root.isObject()) {
                throw invalidProviderResponse();
            }
            JsonNode choices = root.path("choices");
            if (!choices.isArray() || choices.isEmpty()) {
                throw invalidProviderResponse();
            }

            JsonNode choice = choices.get(0);
            if ("length".equals(choice.path("finish_reason").asText())) {
                log.warn("OpenAI stopped generation at the configured output limit (finish_reason=length).");
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The provider stopped before returning a complete project. Your full requirements were sent, "
                        + "but the response exceeded the configured output limit. Please retry; if it recurs, "
                        + "reduce the number of requested starter files without removing requirements."
                );
            }

            JsonNode messageContent = choice.path("message").path("content");
            if (!messageContent.isTextual() || messageContent.asText().isBlank()) {
                throw invalidProviderResponse();
            }

            String content = stripCodeFences(messageContent.asText());
            validateGeneratedPlan(mapper.readTree(content));
            return content;

        } catch (ResourceAccessException ex) {
            if (hasTimeoutCause(ex)) {
                log.warn("OpenAI request timed out.");
                throw new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Timed out waiting for OpenAI to generate the project. Please try again."
                );
            }
            log.warn("Could not connect to OpenAI: {}", ex.getClass().getSimpleName());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Could not connect to the AI provider. Please try again."
            );
        } catch (RestClientException ex) {
            log.warn("OpenAI request failed: {}", ex.getClass().getSimpleName());
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "The AI provider could not complete the request. Please try again."
            );
        } catch (JsonProcessingException ex) {
            log.warn("OpenAI returned malformed project JSON.");
            throw invalidProviderResponse();
        }
    }

    private void validateStack(String label, String value, Set<String> supportedValues) {
        if (value == null || !supportedValues.contains(value)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                label + " technology is unsupported. Choose one of: "
                    + String.join(", ", supportedValues) + "."
            );
        }
    }

    private String paletteInstruction(ProjectRequestDTO.ColorPaletteDTO palette) {
        if (palette == null) {
            return "";
        }

        String name = palette.getName();
        if (name == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Choose a supported color palette."
            );
        }
        PaletteColors colors;
        if ("Custom".equals(name)) {
            if (!isHexColor(palette.getPrimary())
                    || !isHexColor(palette.getSecondary())
                    || !isHexColor(palette.getAccent())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Custom palette colors must use the #RRGGBB format for primary, secondary, and accent."
                );
            }
            colors = new PaletteColors(palette.getPrimary(), palette.getSecondary(), palette.getAccent());
        } else {
            colors = COLOR_PALETTES.get(name);
            if (colors == null || hasCustomColors(palette)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a supported color palette. Custom colors are only accepted for the Custom palette."
                );
            }
        }

        return "Website color palette: " + name
            + "; primary " + colors.primary()
            + ", secondary " + colors.secondary()
            + ", accent " + colors.accent()
            + ". Apply these colors consistently to the generated application and previewHtml.";
    }

    private boolean hasCustomColors(ProjectRequestDTO.ColorPaletteDTO palette) {
        return palette.getPrimary() != null
            || palette.getSecondary() != null
            || palette.getAccent() != null;
    }

    private boolean isHexColor(String color) {
        return color != null && HEX_COLOR.matcher(color).matches();
    }

    private boolean isMernStack(ProjectRequestDTO request) {
        return "React".equals(request.getFrontend())
            && "Node.js".equals(request.getBackend())
            && "MongoDB".equals(request.getDatabase());
    }

    private ResponseEntity<String> requestWithBoundedRetries(HttpEntity<Map<String, Object>> entity) {
        for (int attempt = 1; attempt <= MAX_PROVIDER_ATTEMPTS; attempt++) {
            try {
                return restTemplate.exchange(apiUrl, HttpMethod.POST, entity, String.class);
            } catch (HttpStatusCodeException ex) {
                if (ex.getStatusCode().value() != 429) {
                    log.warn("OpenAI returned HTTP {}", ex.getStatusCode().value());
                    throw providerError(ex.getStatusCode(), providerErrorCode(ex.getResponseBodyAsString()));
                }

                ProviderError providerError = classifyRateLimit(ex.getResponseBodyAsString());
                Duration retryAfter = retryAfter(ex.getResponseHeaders());
                boolean retryAfterPresent = ex.getResponseHeaders() != null
                    && ex.getResponseHeaders().getFirst(HttpHeaders.RETRY_AFTER) != null;
                if (providerError.kind() == ProviderErrorKind.QUOTA) {
                    log.warn("OpenAI returned HTTP 429 due to exhausted provider quota.");
                    throw rateLimitError(providerError, null, false);
                }
                if (providerError.kind() != ProviderErrorKind.RATE_LIMIT) {
                    log.warn("OpenAI returned HTTP 429 with an unclassified provider error.");
                    throw rateLimitError(providerError, retryAfter, false);
                }

                if (attempt == MAX_PROVIDER_ATTEMPTS
                        || (retryAfterPresent && retryAfter == null)
                        || (retryAfter != null && retryAfter.compareTo(MAX_AUTOMATIC_RETRY_WAIT) > 0)) {
                    log.warn("OpenAI rate limit persisted; stopping after {} attempt(s).", attempt);
                    throw rateLimitError(providerError, retryAfter, true);
                }

                Duration backoff = backoffWithJitter(attempt);
                Duration delay = retryAfter != null && retryAfter.compareTo(backoff) > 0
                    ? retryAfter
                    : backoff;
                log.warn("OpenAI rate limit on attempt {}/{}; retrying once after {} ms.",
                    attempt, MAX_PROVIDER_ATTEMPTS, delay.toMillis());
                waitBeforeRetry(delay);
            }
        }
        throw new IllegalStateException("Provider retry loop ended unexpectedly.");
    }

    private ProviderError classifyRateLimit(String responseBody) {
        try {
            JsonNode error = mapper.readTree(responseBody).path("error");
            String code = error.path("code").asText("").toLowerCase();
            String type = error.path("type").asText("").toLowerCase();
            String message = error.path("message").asText("").toLowerCase();

            if (code.equals("insufficient_quota") || type.equals("insufficient_quota")
                    || code.contains("billing") || message.contains("billing")
                    || message.contains("quota") || message.contains("usage limit")) {
                return new ProviderError(ProviderErrorKind.QUOTA);
            }
            if (code.equals("rate_limit_exceeded") || type.equals("rate_limit_error")
                    || message.contains("rate limit") || message.contains("requests per")
                    || message.contains("tokens per")) {
                return new ProviderError(ProviderErrorKind.RATE_LIMIT);
            }
        } catch (JsonProcessingException ignored) {
            // Do not log or expose untrusted provider response bodies.
        }
        return new ProviderError(ProviderErrorKind.UNKNOWN);
    }

    private Duration retryAfter(HttpHeaders headers) {
        if (headers == null) {
            return null;
        }
        String value = headers.getFirst(HttpHeaders.RETRY_AFTER);
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Duration.ofSeconds(Math.max(0, Long.parseLong(value.trim())));
        } catch (NumberFormatException ignored) {
            try {
                Instant retryAt = ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
                return Duration.between(Instant.now(), retryAt).isNegative()
                    ? Duration.ZERO
                    : Duration.between(Instant.now(), retryAt);
            } catch (RuntimeException invalidDate) {
                return null;
            }
        }
    }

    private Duration backoffWithJitter(int attempt) {
        long baseMillis = 250L * (1L << (attempt - 1));
        long lowerBound = baseMillis / 2;
        long upperBound = baseMillis + baseMillis / 2 + 1;
        return Duration.ofMillis(ThreadLocalRandom.current().nextLong(lowerBound, upperBound));
    }

    private void waitBeforeRetry(Duration delay) {
        try {
            Thread.sleep(delay.toMillis());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "The provider retry was interrupted. Please retry generation manually."
            );
        }
    }

    private ResponseStatusException rateLimitError(
            ProviderError providerError,
            Duration retryAfter,
            boolean retriesStopped) {
        String message;
        if (providerError.kind() == ProviderErrorKind.QUOTA) {
            message = "The AI provider API project has exhausted its quota or billing limit. Check the project's "
                + "billing status and usage limits; waiting or retrying will not restore quota.";
        } else if (providerError.kind() == ProviderErrorKind.RATE_LIMIT) {
            message = "The AI provider rate limit was reached (requests-per-minute or tokens-per-minute). "
                + "Wait for the provider's limit window to reset, then retry.";
        } else {
            message = "The AI provider returned HTTP 429 but did not identify the cause. Check the API project's "
                + "usage/billing status and rate limits before retrying.";
        }

        if (retryAfter != null && !retryAfter.isZero()) {
            message += " The provider asked us to wait at least " + Math.max(1, retryAfter.toSeconds())
                + " seconds before retrying.";
        } else if (retriesStopped && providerError.kind() == ProviderErrorKind.RATE_LIMIT) {
            message += " Automatic retries were stopped; please retry later.";
        }
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, message);
    }

    private void validateGeneratedPlan(JsonNode plan) {
        if (plan == null || !plan.isObject()) {
            throw invalidProviderResponse();
        }
        JsonNode files = plan.path("files");
        JsonNode preview = plan.path("previewHtml");
        if (!files.isArray() || files.isEmpty()
                || !preview.isTextual() || preview.asText().isBlank()) {
            throw invalidProviderResponse();
        }

        for (JsonNode file : files) {
            JsonNode path = file.path("path");
            JsonNode fileContent = file.path("content");
            if (!file.isObject() || !path.isTextual() || path.asText().isBlank()
                    || !fileContent.isTextual() || fileContent.asText().isBlank()) {
                throw invalidProviderResponse();
            }
        }
    }

    private boolean hasTimeoutCause(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof SocketTimeoutException) {
                return true;
            }
        }
        return false;
    }

    private ResponseStatusException providerError(HttpStatusCode status, String errorCode) {
        if (status.value() == 401 || status.value() == 403) {
            return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "OpenAI rejected the configured credentials. Check OPENAI_API_KEY and try again."
            );
        }
        if ("model_not_found".equals(errorCode) || "invalid_model".equals(errorCode)) {
            return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "The configured OpenAI model is unavailable to this API project. Check OPENAI_MODEL and model access."
            );
        }
        if (status.value() == 404) {
            return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "The configured AI provider endpoint or model was not found. Check OPENAI_API_URL and OPENAI_MODEL."
            );
        }
        if (status.value() == 400) {
            return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "The AI provider rejected the request configuration. Check the model, endpoint, and supported parameters."
            );
        }
        if (status.value() == 408 || status.value() == 504) {
            return new ResponseStatusException(
                HttpStatus.GATEWAY_TIMEOUT,
                "Timed out waiting for OpenAI to generate the project. Please try again."
            );
        }
        if (status.is4xxClientError()) {
            return new ResponseStatusException(
                HttpStatus.valueOf(status.value()),
                "OpenAI rejected the generation request. Check the configured model and request settings."
            );
        }
        if (status.is5xxServerError()) {
            return new ResponseStatusException(
                status,
                "The AI provider returned HTTP " + status.value()
                    + " while generating the project. Please retry later."
            );
        }
        return new ResponseStatusException(
            HttpStatus.BAD_GATEWAY,
            "The AI provider is temporarily unavailable. Please try again."
        );
    }

    private String providerErrorCode(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return "";
        }
        try {
            return mapper.readTree(responseBody).path("error").path("code").asText("").toLowerCase();
        } catch (JsonProcessingException ignored) {
            return "";
        }
    }

    private ResponseStatusException invalidProviderResponse() {
        log.warn("OpenAI returned an incomplete or invalid project response.");
        return new ResponseStatusException(
            HttpStatus.BAD_GATEWAY,
            "OpenAI returned an incomplete or invalid project. Please retry generation."
        );
    }

    private String stripCodeFences(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```json")) {
            trimmed = trimmed.substring(7);
        } else if (trimmed.startsWith("```")) {
            trimmed = trimmed.substring(3);
        }
        if (trimmed.endsWith("```")) {
            trimmed = trimmed.substring(0, trimmed.length() - 3);
        }
        return trimmed.trim();
    }

    private enum ProviderErrorKind {
        RATE_LIMIT,
        QUOTA,
        UNKNOWN
    }

    private record ProviderError(ProviderErrorKind kind) {
    }

    private record PaletteColors(String primary, String secondary, String accent) {
    }
}
