package org.example.snorojning;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@Testcontainers
@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.docker.compose.enabled=false"
})
@AutoConfigureMockMvc
class SnorojningApplicationTests {

    @Container
    private static final PostgreSQLContainer postgres =
            new PostgreSQLContainer(DockerImageName.parse("postgis/postgis:17-3.5-alpine")
                    .asCompatibleSubstituteFor("postgres"));

    @DynamicPropertySource
    static void postgresProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private MockMvc mockMvc;

    @Test
    void contextLoads() {
    }

    @Test
    void createsAreaAndReturnsGeoJsonAsObject() throws Exception {
        mockMvc.perform(post("/api/areas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Uppfart",
                                  "description": "Vid garaget",
                                  "geometry": {
                                    "type": "Polygon",
                                    "coordinates": [[[18.0, 59.0], [18.1, 59.0], [18.1, 59.1], [18.0, 59.0]]]
                                  }
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Uppfart"))
                .andExpect(jsonPath("$.geometry.type").value("Polygon"));
    }

    @Test
    void createsAndListsBidForArea() throws Exception {
        MvcResult areaResult = mockMvc.perform(post("/api/areas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Parkering",
                                  "geometry": {
                                    "type": "Polygon",
                                    "coordinates": [[[18.0, 59.0], [18.1, 59.0], [18.1, 59.1], [18.0, 59.0]]]
                                  }
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String location = areaResult.getResponse().getHeader("Location");
        String areaId = location.substring(location.lastIndexOf('/') + 1);

        mockMvc.perform(post("/api/areas/{areaId}/bids", areaId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "contractorName": "Snöröj AB",
                                  "contractorEmail": "offer@example.com",
                                  "amount": 125.50,
                                  "message": "Kan börja imorgon"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amount").value(125.50));

        mockMvc.perform(get("/api/areas/{areaId}/bids", areaId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].contractorName").value("Snöröj AB"));
    }
}
