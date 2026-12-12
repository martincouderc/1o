# Orders

An order has one status. It advances one step at a time, from new to paid. Postgres stores it as the `order_status` enum, so a value outside this list cannot be saved.

`record_order` creates it as new: a client and line items, no salesperson, and no stock reserved. Every insert, including `is_demo`, tells the sales agent. Postgres posts `{"orderId":"<uuid>"}` to the `order_created` row in `private.order_agent_webhooks`, with that secret as `Authorization: Bearer`. `update_order_status` moves it. When the status becomes `pending_warehouse`, Postgres posts the same body to the `pending_warehouse` row. That is the only time the warehouse agent is told. Pass the order id, the employee email of the person doing the step, and the next status. `start_packaging` is how a warehouse employee says they are starting: pass the order id and their email, and a pending-warehouse order becomes packaging with that employee as the packer. `list_orders` and `get_order` read it. `check_order_inventory` reports whether the warehouse can cover a set of lines.

The salesperson who takes the order is its seller. That person is the only one in Sales who can confirm it, hand it to the warehouse, or cancel it.

| Next status | Stored value | Who | Effect |
| --- | --- | --- | --- |
| New | `new` | `record_order` | Recorded. The sales agent is told. No salesperson. Stock stays free. |
| Taken | `taken` | Sales | The salesperson becomes the seller. |
| Confirmed | `confirmed` | The seller | Stock is checked. The units are reserved. |
| Pending warehouse | `pending_warehouse` | The seller | Waiting for the warehouse to start. The warehouse agent is told. |
| Packaging | `packaging` | `start_packaging` | That warehouse employee is packaging the order. |
| Pending shipment | `pending_shipment` | Warehouse | Packed, waiting to be sent. |
| Sent | `sent` | Warehouse | The units leave the shelf. The reservation ends. |
| Invoiced | `invoiced` | Accounting | The client has been billed. |
| Paid | `paid` | Accounting | The client has paid. |

Any warehouse employee can start packaging, mark the order pending shipment, send it, and book tracking. Any accountant can invoice it and mark it paid.

## Tracking

`create_tracking` books Dunder Haul Lines for an order that is pending shipment, sent, invoiced, or paid. Dunder Haul Lines is a fake parcel carrier. Pass the order id and a warehouse employee's email. It returns the tracking number, the client's city and state, and an estimated delivery date. The same order keeps the same number. The parcel is labeled when the order is pending shipment, in transit once it is sent, and delivered once it is paid. `get_order` includes the tracking when it exists.

## Cancellation

Sales can cancel a new order. The seller can cancel it while it is taken or confirmed. Warehouse can cancel it while it is pending warehouse, packaging, or pending shipment. A sent order continues through invoiced to paid.

## Stock

Available units are quantity on hand minus units reserved by orders from confirmed through pending shipment. Confirming fails when the warehouse cannot cover the lines. Sending reduces quantity on hand by those lines, and those units are no longer reserved.
