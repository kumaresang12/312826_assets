from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.services import core
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse, CustomerListResponse,
    CustomerAddressCreateRequest, CustomerAddressResponse,
    CustomerEmploymentCreateRequest, CustomerEmploymentUpdateRequest, CustomerEmploymentResponse,
    CustomerFinancialDetailsCreateRequest, CustomerFinancialDetailsUpdateRequest, CustomerFinancialDetailsResponse,
    LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationResponse,
    LoanApplicationDetailResponse, LoanApplicationListResponse,
    LoanApplicationDocumentCreateRequest, LoanApplicationDocumentResponse,
    RiskAssessmentCreateRequest, RiskAssessmentResponse, RiskAssessmentDetailResponse, RiskAssessmentListResponse,
    CreditScoreFetchRequest, CreditScoreResponse, CreditScoreListResponse,
    ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest, ApprovalRuleResponse, ApprovalRuleListResponse,
    ApprovalWorkflowCreateRequest, ApprovalWorkflowResponse, ApprovalWorkflowDetailResponse, ApprovalWorkflowListResponse,
    ApprovalDecisionRequest, RejectionRequest, EscalationRequest,
    BeneficiaryCreateRequest, BeneficiaryUpdateRequest, BeneficiaryResponse, BeneficiaryListResponse,
    DisbursementCreateRequest, DisbursementResponse, DisbursementDetailResponse, DisbursementListResponse,
    EMIScheduleGenerateRequest, EMIScheduleResponse, EMIScheduleListResponse,
    EMIPaymentCreateRequest, EMIPaymentResponse, EMIPaymentListResponse,
    LoanResponse, LoanDetailResponse, LoanListResponse,
    PrepaymentRequest, PrepaymentResponse, LoanStatusHistoryResponse,
    NotificationCreateRequest, NotificationResponse, NotificationListResponse,
    DashboardSummaryResponse, ApplicationTrendsResponse, DisbursementStatsResponse, CollectionPerformanceResponse,
    LoanPortfolioReportResponse, DelinquencyReportResponse, DisbursementReportResponse,
    AuditLogResponse, AuditLogListResponse
)

router = APIRouter()


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    kyc_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(store, search=search, kyc_status=kyc_status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


# Customer Address endpoints
@router.get("/customers/{customer_id}/addresses", response_model=List[CustomerAddressResponse])
def list_customer_addresses(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return core.list_customer_addresses(store, customer_id)


@router.post("/customers/{customer_id}/addresses", response_model=CustomerAddressResponse, status_code=201)
def create_customer_address(customer_id: str, body: CustomerAddressCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return core.create_customer_address(store, customer_id, body)


# Customer Employment endpoints
@router.get("/customers/{customer_id}/employment", response_model=CustomerEmploymentResponse)
def get_customer_employment(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    result = core.get_customer_employment(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Employment details not found")
    return result


@router.post("/customers/{customer_id}/employment", response_model=CustomerEmploymentResponse, status_code=201)
def create_customer_employment(customer_id: str, body: CustomerEmploymentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return core.create_customer_employment(store, customer_id, body)


@router.put("/customers/{customer_id}/employment", response_model=CustomerEmploymentResponse)
def update_customer_employment(customer_id: str, body: CustomerEmploymentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    result = core.update_customer_employment(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Employment details not found")
    return result


# Customer Financial Details endpoints
@router.get("/customers/{customer_id}/financial-details", response_model=CustomerFinancialDetailsResponse)
def get_customer_financial_details(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    result = core.get_customer_financial_details(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Financial details not found")
    return result


@router.post("/customers/{customer_id}/financial-details", response_model=CustomerFinancialDetailsResponse, status_code=201)
def create_customer_financial_details(customer_id: str, body: CustomerFinancialDetailsCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return core.create_customer_financial_details(store, customer_id, body)


@router.put("/customers/{customer_id}/financial-details", response_model=CustomerFinancialDetailsResponse)
def update_customer_financial_details(customer_id: str, body: CustomerFinancialDetailsUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    result = core.update_customer_financial_details(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Financial details not found")
    return result


# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(store, search=search, status=status, channel=channel,
                                       min_amount=min_amount, max_amount=max_amount,
                                       from_date=from_date, to_date=to_date,
                                       sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, body.customer_id)
    if not customer:
        raise HTTPException(status_code=400, detail="Customer not found")
    return core.create_loan_application(store, body)


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationDetailResponse)
def get_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan_application_detail(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(application_id: str, body: LoanApplicationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Loan Application Documents endpoints
@router.get("/loan-applications/{application_id}/documents", response_model=List[LoanApplicationDocumentResponse])
def list_application_documents(application_id: str, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return core.list_application_documents(store, application_id)


@router.post("/loan-applications/{application_id}/documents", response_model=LoanApplicationDocumentResponse, status_code=201)
def upload_application_document(application_id: str, body: LoanApplicationDocumentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return core.upload_application_document(store, application_id, body)


@router.delete("/loan-applications/{application_id}/documents/{document_id}", status_code=204)
def delete_application_document(application_id: str, document_id: str, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    result = core.delete_application_document(store, application_id, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Risk Assessment endpoints
@router.get("/risk-assessments", response_model=RiskAssessmentListResponse)
def list_risk_assessments(
    application_id: Optional[str] = Query(default=None),
    risk_grade: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=1000),
    max_score: Optional[int] = Query(default=None, ge=0, le=1000),
    fraud_flag: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_risk_assessments(store, application_id=application_id, risk_grade=risk_grade,
                                      min_score=min_score, max_score=max_score, fraud_flag=fraud_flag,
                                      sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/risk-assessments", response_model=RiskAssessmentResponse, status_code=201)
def create_risk_assessment(body: RiskAssessmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(body.application_id)
    if not app:
        raise HTTPException(status_code=400, detail="Loan application not found")
    return core.create_risk_assessment(store, body)


@router.get("/risk-assessments/{assessment_id}", response_model=RiskAssessmentDetailResponse)
def get_risk_assessment(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_risk_assessment_detail(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    return result


# Credit Score endpoints
@router.get("/credit-scores", response_model=CreditScoreListResponse)
def list_credit_scores(
    customer_id: Optional[str] = Query(default=None),
    bureau: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=300, le=900),
    max_score: Optional[int] = Query(default=None, ge=300, le=900),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_credit_scores(store, customer_id=customer_id, bureau=bureau,
                                   min_score=min_score, max_score=max_score,
                                   page=page, page_size=page_size)


@router.post("/credit-scores", response_model=CreditScoreResponse, status_code=201)
def fetch_credit_score(body: CreditScoreFetchRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, body.customer_id)
    if not customer:
        raise HTTPException(status_code=400, detail="Customer not found")
    return core.fetch_credit_score(store, body)


@router.get("/credit-scores/{score_id}", response_model=CreditScoreResponse)
def get_credit_score(score_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_credit_score(store, score_id)
    if not result:
        raise HTTPException(status_code=404, detail="Credit score not found")
    return result


# Approval Workflow endpoints
@router.get("/approval-workflows", response_model=ApprovalWorkflowListResponse)
def list_approval_workflows(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    current_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approval_workflows(store, application_id=application_id, status=status,
                                        current_level=current_level, sort_by=sort_by, order=order,
                                        page=page, page_size=page_size)


@router.post("/approval-workflows", response_model=ApprovalWorkflowResponse, status_code=201)
def create_approval_workflow(body: ApprovalWorkflowCreateRequest, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(body.application_id)
    if not app:
        raise HTTPException(status_code=400, detail="Loan application not found")
    return core.create_approval_workflow(store, body)


@router.get("/approval-workflows/{workflow_id}", response_model=ApprovalWorkflowDetailResponse)
def get_approval_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval_workflow_detail(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    return result


@router.post("/approval-workflows/{workflow_id}/approve", response_model=ApprovalWorkflowResponse)
def approve_workflow_step(workflow_id: str, body: ApprovalDecisionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_workflow_step(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/approval-workflows/{workflow_id}/reject", response_model=ApprovalWorkflowResponse)
def reject_workflow_step(workflow_id: str, body: RejectionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_workflow_step(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/approval-workflows/{workflow_id}/escalate", response_model=ApprovalWorkflowResponse)
def escalate_workflow(workflow_id: str, body: EscalationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.escalate_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Approval Rules endpoints
@router.get("/approval-rules", response_model=ApprovalRuleListResponse)
def list_approval_rules(
    is_active: Optional[bool] = Query(default=None),
    approval_level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approval_rules(store, is_active=is_active, approval_level=approval_level,
                                    page=page, page_size=page_size)


@router.post("/approval-rules", response_model=ApprovalRuleResponse, status_code=201)
def create_approval_rule(body: ApprovalRuleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_approval_rule(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/approval-rules/{rule_id}", response_model=ApprovalRuleResponse)
def get_approval_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return result


@router.put("/approval-rules/{rule_id}", response_model=ApprovalRuleResponse)
def update_approval_rule(rule_id: str, body: ApprovalRuleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_approval_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return result


@router.delete("/approval-rules/{rule_id}", status_code=204)
def delete_approval_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_approval_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return None


# Disbursement endpoints
@router.get("/disbursements", response_model=DisbursementListResponse)
def list_disbursements(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursements(store, application_id=application_id, status=status, channel=channel,
                                   from_date=from_date, to_date=to_date, sort_by=sort_by, order=order,
                                   page=page, page_size=page_size)


@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def create_disbursement(body: DisbursementCreateRequest, store: dict[str, Any] = Depends(get_store)):
    app = store["loan_applications"].get(body.application_id)
    if not app:
        raise HTTPException(status_code=400, detail="Loan application not found")
    beneficiary = store["beneficiaries"].get(body.beneficiary_id)
    if not beneficiary:
        raise HTTPException(status_code=400, detail="Beneficiary not found")
    result = core.create_disbursement(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/disbursements/{disbursement_id}", response_model=DisbursementDetailResponse)
def get_disbursement(disbursement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_disbursement_detail(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    return result


@router.post("/disbursements/{disbursement_id}/retry", response_model=DisbursementResponse)
def retry_disbursement(disbursement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.retry_disbursement(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Beneficiary endpoints
@router.get("/beneficiaries", response_model=BeneficiaryListResponse)
def list_beneficiaries(
    customer_id: Optional[str] = Query(default=None),
    is_verified: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_beneficiaries(store, customer_id=customer_id, is_verified=is_verified,
                                   page=page, page_size=page_size)


@router.post("/beneficiaries", response_model=BeneficiaryResponse, status_code=201)
def create_beneficiary(body: BeneficiaryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, body.customer_id)
    if not customer:
        raise HTTPException(status_code=400, detail="Customer not found")
    return core.create_beneficiary(store, body)


@router.get("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def get_beneficiary(beneficiary_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_beneficiary(store, beneficiary_id)
    if not result:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return result


@router.put("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def update_beneficiary(beneficiary_id: str, body: BeneficiaryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_beneficiary(store, beneficiary_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return result


@router.delete("/beneficiaries/{beneficiary_id}", status_code=204)
def delete_beneficiary(beneficiary_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_beneficiary(store, beneficiary_id)
    if not result:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return None


@router.post("/beneficiaries/{beneficiary_id}/verify", response_model=BeneficiaryResponse)
def verify_beneficiary(beneficiary_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_beneficiary(store, beneficiary_id)
    if not result:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return result


# EMI Schedule endpoints
@router.get("/emi-schedules", response_model=EMIScheduleListResponse)
def list_emi_schedules(
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_emi_schedules(store, loan_id=loan_id, status=status, from_date=from_date,
                                   to_date=to_date, sort_by=sort_by, order=order,
                                   page=page, page_size=page_size)


@router.post("/emi-schedules", response_model=List[EMIScheduleResponse], status_code=201)
def generate_emi_schedule(body: EMIScheduleGenerateRequest, store: dict[str, Any] = Depends(get_store)):
    loan = store["loans"].get(body.loan_id)
    if not loan:
        raise HTTPException(status_code=400, detail="Loan not found")
    return core.generate_emi_schedule(store, body)


@router.get("/emi-schedules/{schedule_id}", response_model=EMIScheduleResponse)
def get_emi_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emi_schedule(store, schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    return result


# EMI Payment endpoints
@router.get("/emi-payments", response_model=EMIPaymentListResponse)
def list_emi_payments(
    schedule_id: Optional[str] = Query(default=None),
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_mode: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_emi_payments(store, schedule_id=schedule_id, loan_id=loan_id, status=status,
                                  payment_mode=payment_mode, from_date=from_date, to_date=to_date,
                                  page=page, page_size=page_size)


@router.post("/emi-payments", response_model=EMIPaymentResponse, status_code=201)
def record_emi_payment(body: EMIPaymentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    schedule = store["emi_schedules"].get(body.schedule_id)
    if not schedule:
        raise HTTPException(status_code=400, detail="EMI schedule not found")
    return core.record_emi_payment(store, body)


@router.get("/emi-payments/{payment_id}", response_model=EMIPaymentResponse)
def get_emi_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emi_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="EMI payment not found")
    return result


# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def list_loans(
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(store, customer_id=customer_id, status=status, search=search,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/loans/{loan_id}", response_model=LoanDetailResponse)
def get_loan(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan_detail(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.post("/loans/{loan_id}/prepay", response_model=PrepaymentResponse)
def prepay_loan(loan_id: str, body: PrepaymentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.prepay_loan(store, loan_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/loans/{loan_id}/status-history", response_model=List[LoanStatusHistoryResponse])
def get_loan_status_history(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    loan = store["loans"].get(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.get_loan_status_history(store, loan_id)


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    customer_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, customer_id=customer_id, type=type, status=status,
                                   is_read=is_read, page=page, page_size=page_size)


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def send_notification(body: NotificationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, body.customer_id)
    if not customer:
        raise HTTPException(status_code=400, detail="Customer not found")
    return core.send_notification(store, body)


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/{notification_id}/mark-read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/application-trends", response_model=ApplicationTrendsResponse)
def get_application_trends(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_application_trends(store, period)


@router.get("/dashboard/disbursement-stats", response_model=DisbursementStatsResponse)
def get_disbursement_stats(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursement_stats(store, period)


@router.get("/dashboard/collection-performance", response_model=CollectionPerformanceResponse)
def get_collection_performance(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_collection_performance(store, period)


# Report endpoints
@router.get("/reports/loan-portfolio", response_model=LoanPortfolioReportResponse)
def get_loan_portfolio_report(
    as_of_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_portfolio_report(store, as_of_date)


@router.get("/reports/delinquency", response_model=DelinquencyReportResponse)
def get_delinquency_report(
    as_of_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_delinquency_report(store, as_of_date)


@router.get("/reports/disbursement", response_model=DisbursementReportResponse)
def get_disbursement_report(
    from_date: date = Query(...),
    to_date: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursement_report(store, from_date, to_date)


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(store, entity_type=entity_type, entity_id=entity_id, action=action,
                                from_date=from_date, to_date=to_date, page=page, page_size=page_size)