from pydantic import BaseModel


class RecommendationRequest(BaseModel):

    state: str
    district: str

    farm_size: float

    soil_type: str

    water_availability: str