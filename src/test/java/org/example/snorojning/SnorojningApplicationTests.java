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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:snorojning-test",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.docker.compose.enabled=false"
})
@AutoConfigureMockMvc
class SnorojningApplicationTests {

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
