"""API routes for all entities."""
from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    InvoiceCreate, InvoiceUpdate, InvoiceResponse, PaginatedInvoiceResponse,
    VendorCreate, VendorUpdate, VendorResponse, PaginatedVendorResponse,
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PaginatedPurchaseOrderResponse,
    ComplaintCreate, ComplaintUpdate, ComplaintResponse, PaginatedComplaintResponse,
    CustomerCreate, CustomerUpdate, CustomerResponse, PaginatedCustomerResponse,
    SupplyChainEventCreate, SupplyChainEventResponse, PaginatedSupplyChainEventResponse,
    ShipmentCreate, ShipmentUpdate, ShipmentResponse, PaginatedShipmentResponse,
    InventoryItemCreate, InventoryItemUpdate, InventoryItemResponse, PaginatedInventoryItemResponse,
    ReorderRequest, ReorderResponse,
    SupplierCreate, SupplierUpdate, SupplierResponse, PaginatedSupplierResponse,
    PipelineExecutionResponse, PaginatedPipelineExecutionResponse,
    ApprovalAction, RejectionAction, EscalationAction, ResolutionAction,
    ApprovalRequestResponse, PaginatedApprovalRequestResponse,
    AuditLogResponse, PaginatedAuditLogResponse,
    PromptTemplateCreate, PromptTemplateUpdate, PromptTemplateResponse, PaginatedPromptTemplateResponse,
    EscalationRuleCreate, EscalationRuleUpdate, EscalationRuleResponse, PaginatedEscalationRuleResponse,
    IntegrationCreate, IntegrationUpdate, IntegrationResponse, PaginatedIntegrationResponse,
    IntegrationTestResult, IntegrationSyncResponse,
    UserCreate, UserUpdate, UserResponse, PaginatedUserResponse,
    DashboardMetrics, SLAStatusResponse,
)

router = APIRouter()


# ============== Invoice Routes ==============
@router.get("/invoices", response_model=PaginatedInvoiceResponse)
def list_invoices(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approval_tier: Optional[str] = Query(default=None),
    vendor_id: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None, ge=0),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_invoices(
        store, search=search, status=status, approval_tier=approval_tier,
        vendor_id=vendor_id, min_amount=min_amount, max_amount=max_amount,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(body: InvoiceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_invoice(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_invoice(store, invoice_id)
    if not result:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.put("/invoices/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(invoice_id: str, body: InvoiceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_invoice(store, invoice_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_invoice(store, invoice_id):
        raise HTTPException(status_code=404, detail="Invoice not found")
    return None


@router.post("/invoices/{invoice_id}/process", response_model=PipelineExecutionResponse)
def process_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.process_invoice(store, invoice_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/invoices/{invoice_id}/approve", response_model=InvoiceResponse)
def approve_invoice(invoice_id: str, body: ApprovalAction, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_invoice(store, invoice_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


@router.post("/invoices/{invoice_id}/reject", response_model=InvoiceResponse)
def reject_invoice(invoice_id: str, body: RejectionAction, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_invoice(store, invoice_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


# ============== Vendor Routes ==============
@router.get("/vendors", response_model=PaginatedVendorResponse)
def list_vendors(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_vendors(store, search=search, status=status, page=page, page_size=page_size)


@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(body: VendorCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_vendor(store, body)


@router.get("/vendors/{vendor_id}", response_model=VendorResponse)
def get_vendor(vendor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_vendor(store, vendor_id)
    if not result:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.put("/vendors/{vendor_id}", response_model=VendorResponse)
def update_vendor(vendor_id: str, body: VendorUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_vendor(store, vendor_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.delete("/vendors/{vendor_id}", status_code=204)
def delete_vendor(vendor_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_vendor(store, vendor_id):
        raise HTTPException(status_code=404, detail="Vendor not found")
    return None


# ============== Purchase Order Routes ==============
@router.get("/purchase-orders", response_model=PaginatedPurchaseOrderResponse)
def list_purchase_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    vendor_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_purchase_orders(store, search=search, status=status, vendor_id=vendor_id, page=page, page_size=page_size)


@router.post("/purchase-orders", response_model=PurchaseOrderResponse, status_code=201)
def create_purchase_order(body: PurchaseOrderCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_purchase_order(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
def get_purchase_order(po_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_purchase_order(store, po_id)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return result


@router.put("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
def update_purchase_order(po_id: str, body: PurchaseOrderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_purchase_order(store, po_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return result


@router.delete("/purchase-orders/{po_id}", status_code=204)
def delete_purchase_order(po_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_purchase_order(store, po_id):
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return None


# ============== Complaint Routes ==============
@router.get("/complaints", response_model=PaginatedComplaintResponse)
def list_complaints(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    approval_tier: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_complaints(
        store, search=search, status=status, priority=priority, channel=channel,
        approval_tier=approval_tier, customer_id=customer_id, date_from=date_from,
        date_to=date_to, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/complaints", response_model=ComplaintResponse, status_code=201)
def create_complaint(body: ComplaintCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_complaint(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/complaints/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(complaint_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_complaint(store, complaint_id)
    if not result:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return result


@router.put("/complaints/{complaint_id}", response_model=ComplaintResponse)
def update_complaint(complaint_id: str, body: ComplaintUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_complaint(store, complaint_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return result


@router.delete("/complaints/{complaint_id}", status_code=204)
def delete_complaint(complaint_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_complaint(store, complaint_id):
        raise HTTPException(status_code=404, detail="Complaint not found")
    return None


@router.post("/complaints/{complaint_id}/analyze", response_model=PipelineExecutionResponse)
def analyze_complaint(complaint_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.analyze_complaint(store, complaint_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/complaints/{complaint_id}/resolve", response_model=ComplaintResponse)
def resolve_complaint(complaint_id: str, body: ResolutionAction, store: dict[str, Any] = Depends(get_store)):
    result = core.resolve_complaint(store, complaint_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


@router.post("/complaints/{complaint_id}/escalate", response_model=ComplaintResponse)
def escalate_complaint(complaint_id: str, body: EscalationAction, store: dict[str, Any] = Depends(get_store)):
    result = core.escalate_complaint(store, complaint_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


# ============== Customer Routes ==============
@router.get("/customers", response_model=PaginatedCustomerResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_customers(store, search=search, tier=tier, page=page, page_size=page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_customer(store, customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


# ============== Supply Chain Event Routes ==============
@router.get("/supply-chain-events", response_model=PaginatedSupplyChainEventResponse)
def list_supply_chain_events(
    search: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    shipment_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_supply_chain_events(
        store, search=search, event_type=event_type, status=status,
        shipment_id=shipment_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/supply-chain-events", response_model=SupplyChainEventResponse, status_code=201)
def create_supply_chain_event(body: SupplyChainEventCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_supply_chain_event(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/supply-chain-events/{event_id}", response_model=SupplyChainEventResponse)
def get_supply_chain_event(event_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_supply_chain_event(store, event_id)
    if not result:
        raise HTTPException(status_code=404, detail="Supply chain event not found")
    return result


@router.delete("/supply-chain-events/{event_id}", status_code=204)
def delete_supply_chain_event(event_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_supply_chain_event(store, event_id):
        raise HTTPException(status_code=404, detail="Supply chain event not found")
    return None


# ============== Shipment Routes ==============
@router.get("/shipments", response_model=PaginatedShipmentResponse)
def list_shipments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    supplier_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_shipments(store, search=search, status=status, supplier_id=supplier_id, page=page, page_size=page_size)


@router.post("/shipments", response_model=ShipmentResponse, status_code=201)
def create_shipment(body: ShipmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_shipment(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/shipments/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(shipment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_shipment(store, shipment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return result


@router.put("/shipments/{shipment_id}", response_model=ShipmentResponse)
def update_shipment(shipment_id: str, body: ShipmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_shipment(store, shipment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return result


@router.delete("/shipments/{shipment_id}", status_code=204)
def delete_shipment(shipment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_shipment(store, shipment_id):
        raise HTTPException(status_code=404, detail="Shipment not found")
    return None


# ============== Inventory Item Routes ==============
@router.get("/inventory-items", response_model=PaginatedInventoryItemResponse)
def list_inventory_items(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    supplier_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_inventory_items(store, search=search, status=status, supplier_id=supplier_id, page=page, page_size=page_size)


@router.post("/inventory-items", response_model=InventoryItemResponse, status_code=201)
def create_inventory_item(body: InventoryItemCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_inventory_item(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/inventory-items/{item_id}", response_model=InventoryItemResponse)
def get_inventory_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_inventory_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return result


@router.put("/inventory-items/{item_id}", response_model=InventoryItemResponse)
def update_inventory_item(item_id: str, body: InventoryItemUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_inventory_item(store, item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return result


@router.delete("/inventory-items/{item_id}", status_code=204)
def delete_inventory_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_inventory_item(store, item_id):
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return None


@router.post("/inventory-items/{item_id}/reorder", response_model=ReorderResponse)
def trigger_reorder(item_id: str, body: ReorderRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.trigger_reorder(store, item_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


# ============== Supplier Routes ==============
@router.get("/suppliers", response_model=PaginatedSupplierResponse)
def list_suppliers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_suppliers(store, search=search, status=status, page=page, page_size=page_size)


@router.post("/suppliers", response_model=SupplierResponse, status_code=201)
def create_supplier(body: SupplierCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_supplier(store, body)


@router.get("/suppliers/{supplier_id}", response_model=SupplierResponse)
def get_supplier(supplier_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_supplier(store, supplier_id)
    if not result:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return result


@router.put("/suppliers/{supplier_id}", response_model=SupplierResponse)
def update_supplier(supplier_id: str, body: SupplierUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_supplier(store, supplier_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return result


@router.delete("/suppliers/{supplier_id}", status_code=204)
def delete_supplier(supplier_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_supplier(store, supplier_id):
        raise HTTPException(status_code=404, detail="Supplier not found")
    return None


# ============== Pipeline Execution Routes ==============
@router.get("/pipeline-executions", response_model=PaginatedPipelineExecutionResponse)
def list_pipeline_executions(
    pipeline_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipeline_executions(
        store, pipeline_type=pipeline_type, status=status, entity_id=entity_id,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/pipeline-executions/{execution_id}", response_model=PipelineExecutionResponse)
def get_pipeline_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_pipeline_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline execution not found")
    return result


@router.post("/pipeline-executions/{execution_id}/cancel", response_model=PipelineExecutionResponse)
def cancel_pipeline_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_pipeline_execution(store, execution_id)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


# ============== Approval Request Routes ==============
@router.get("/approval-requests", response_model=PaginatedApprovalRequestResponse)
def list_approval_requests(
    entity_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sla_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sla_deadline"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_approval_requests(
        store, entity_type=entity_type, status=status, tier=tier,
        assignee_id=assignee_id, sla_status=sla_status, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.get("/approval-requests/{request_id}", response_model=ApprovalRequestResponse)
def get_approval_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval_request(store, request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval request not found")
    return result


@router.post("/approval-requests/{request_id}/approve", response_model=ApprovalRequestResponse)
def approve_request(request_id: str, body: ApprovalAction, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_request(store, request_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


@router.post("/approval-requests/{request_id}/reject", response_model=ApprovalRequestResponse)
def reject_request(request_id: str, body: RejectionAction, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_request(store, request_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


@router.post("/approval-requests/{request_id}/escalate", response_model=ApprovalRequestResponse)
def escalate_request(request_id: str, body: EscalationAction, store: dict[str, Any] = Depends(get_store)):
    result = core.escalate_request(store, request_id, body)
    if "error" in result:
        raise HTTPException(status_code=404 if "not found" in result["error"].lower() else 422, detail=result["error"])
    return result


# ============== Audit Log Routes ==============
@router.get("/audit-logs", response_model=PaginatedAuditLogResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    actor_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id, action=action,
        actor_type=actor_type, date_from=date_from, date_to=date_to,
        page=page, page_size=page_size
    )


@router.get("/audit-logs/{log_id}", response_model=AuditLogResponse)
def get_audit_log(log_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_audit_log(store, log_id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# ============== Prompt Template Routes ==============
@router.get("/prompt-templates", response_model=PaginatedPromptTemplateResponse)
def list_prompt_templates(
    pipeline_type: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_prompt_templates(
        store, pipeline_type=pipeline_type, task_type=task_type,
        is_active=is_active, page=page, page_size=page_size
    )


@router.post("/prompt-templates", response_model=PromptTemplateResponse, status_code=201)
def create_prompt_template(body: PromptTemplateCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_prompt_template(store, body)


@router.get("/prompt-templates/{template_id}", response_model=PromptTemplateResponse)
def get_prompt_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_prompt_template(store, template_id)
    if not result:
        raise HTTPException(status_code=404, detail="Prompt template not found")
    return result


@router.put("/prompt-templates/{template_id}", response_model=PromptTemplateResponse)
def update_prompt_template(template_id: str, body: PromptTemplateUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_prompt_template(store, template_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Prompt template not found")
    return result


@router.delete("/prompt-templates/{template_id}", status_code=204)
def delete_prompt_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_prompt_template(store, template_id):
        raise HTTPException(status_code=404, detail="Prompt template not found")
    return None


# ============== Escalation Rule Routes ==============
@router.get("/escalation-rules", response_model=PaginatedEscalationRuleResponse)
def list_escalation_rules(
    pipeline_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_escalation_rules(
        store, pipeline_type=pipeline_type, is_active=is_active,
        page=page, page_size=page_size
    )


@router.post("/escalation-rules", response_model=EscalationRuleResponse, status_code=201)
def create_escalation_rule(body: EscalationRuleCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_escalation_rule(store, body)


@router.get("/escalation-rules/{rule_id}", response_model=EscalationRuleResponse)
def get_escalation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_escalation_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Escalation rule not found")
    return result


@router.put("/escalation-rules/{rule_id}", response_model=EscalationRuleResponse)
def update_escalation_rule(rule_id: str, body: EscalationRuleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_escalation_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Escalation rule not found")
    return result


@router.delete("/escalation-rules/{rule_id}", status_code=204)
def delete_escalation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_escalation_rule(store, rule_id):
        raise HTTPException(status_code=404, detail="Escalation rule not found")
    return None


# ============== Dashboard Routes ==============
@router.get("/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics(
    pipeline_type: Optional[str] = Query(default=None),
    period: str = Query(default="today"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_metrics(store, pipeline_type=pipeline_type, period=period)


@router.get("/dashboard/sla-status", response_model=SLAStatusResponse)
def get_sla_status(
    pipeline_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sla_status(store, pipeline_type=pipeline_type)


# ============== Integration Routes ==============
@router.get("/integrations", response_model=PaginatedIntegrationResponse)
def list_integrations(
    system_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_integrations(store, system_type=system_type, status=status, page=page, page_size=page_size)


@router.post("/integrations", response_model=IntegrationResponse, status_code=201)
def create_integration(body: IntegrationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_integration(store, body)


@router.get("/integrations/{integration_id}", response_model=IntegrationResponse)
def get_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.put("/integrations/{integration_id}", response_model=IntegrationResponse)
def update_integration(integration_id: str, body: IntegrationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.delete("/integrations/{integration_id}", status_code=204)
def delete_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_integration(store, integration_id):
        raise HTTPException(status_code=404, detail="Integration not found")
    return None


@router.post("/integrations/{integration_id}/test", response_model=IntegrationTestResult)
def test_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_integration(store, integration_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/integrations/{integration_id}/sync", response_model=IntegrationSyncResponse)
def trigger_integration_sync(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.trigger_integration_sync(store, integration_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# ============== User Routes ==============
@router.get("/users", response_model=PaginatedUserResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, is_active=is_active, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None