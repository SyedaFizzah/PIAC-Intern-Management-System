from pydantic import BaseModel, Field


class DepartmentSignatorySelection(BaseModel):
    department_id: int = Field(gt=0)
    signatory_id: int = Field(gt=0)


class BulkDocumentGenerationRequest(BaseModel):
    intern_ids: list[int] = Field(min_length=1, max_length=100)
    signatories: list[DepartmentSignatorySelection] = Field(default_factory=list)
    include_signature: bool = False


class BulkIdCardRequest(BaseModel):
    intern_ids: list[int] = Field(min_length=1, max_length=100)


class SecurityLetterGenerationRequest(BaseModel):
    intern_ids: list[int] = Field(min_length=1, max_length=15)
    signatory_id: int = Field(gt=0)
    include_signature: bool = False
