from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.services.documents import generate_internship_certificate
from app.database import get_db

router = APIRouter(prefix="/internship-certificate", tags=["Internship Certificates"])


@router.post("/{intern_id}")
def create_internship_certificate(intern_id: int, db: Session = Depends(get_db)):
	try:
		docx_path = generate_internship_certificate(db, intern_id)
	except ValueError as e:
		raise HTTPException(status_code=404, detail=str(e))
	except FileNotFoundError as e:
		raise HTTPException(status_code=500, detail=str(e))

	return FileResponse(
		path=docx_path,
		media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		filename=docx_path.name,
	)

