# Dunder Mifflin

The paper company: its branches, staff, clients, catalog, and the orders those clients place.

## Language

**Order**:
A client's request for paper, from the moment it is recorded until it is paid or cancelled.
_Avoid_: Sale, ticket

**New**:
An order that has been recorded and that no salesperson has taken.
_Avoid_: Open, draft

**Taken**:
An order a salesperson has claimed and not yet confirmed.
_Avoid_: Assigned, owned

**Confirmed**:
An order the salesperson who took it has committed to fill. Its units are reserved.
_Avoid_: Open, accepted

**Pending warehouse**:
A confirmed order waiting for the warehouse to start packaging.
_Avoid_: Pending, queued

**Packaging**:
An order a warehouse employee is packing.
_Avoid_: Picking, fulfilling

**Pending shipment**:
An order that is packed and waiting to be sent.
_Avoid_: Pending, ready

**Sent**:
An order that has left the warehouse. Its units are no longer on the shelf.
_Avoid_: Shipped, fulfilled

**Invoiced**:
A sent order that accounting has billed and the client has not paid.
_Avoid_: Billed

**Paid**:
An order the client has paid.
_Avoid_: Fulfilled, closed

**Cancelled**:
An order stopped before it was sent.
_Avoid_: Void, deleted

**Dunder Haul Lines**:
The fake parcel carrier that carries a packed order.
_Avoid_: DHL, UPS, FedEx

**Tracking**:
The Dunder Haul Lines number for a packed order, with the city it is going to and the day it should arrive.
_Avoid_: Waybill, shipment number

**Reservation**:
Units promised to a confirmed order that are still in the building. They count against what can be promised next, until the order is sent.
_Avoid_: Allocation, hold
