# Orders

An order has one status. It advances one step at a time, from new to paid.

`record_order` creates it as new: a client and line items, no salesperson, and no stock reserved. `update_order_status` moves it. Pass the order id, the employee email of the person doing the step, and the next status. `list_orders` and `get_order` read it. `check_order_inventory` reports whether the warehouse can cover a set of lines.

The salesperson who takes the order is its seller. That person is the only one in Sales who can confirm it, hand it to the warehouse, or cancel it.

| Next status | Stored value | Who | Effect |
| --- | --- | --- | --- |
| New | `new` | `record_order` | Recorded. No salesperson. Stock stays free. |
| Taken | `taken` | Sales | The salesperson becomes the seller. |
| Confirmed | `confirmed` | The seller | Stock is checked. The units are reserved. |
| Pending warehouse | `pending_warehouse` | The seller | Waiting for the warehouse to start. |
| Packaging | `packaging` | Warehouse | That employee is packaging the order. |
| Pending shipment | `pending_shipment` | Warehouse | Packed, waiting to be sent. |
| Sent | `sent` | Warehouse | The units leave the shelf. The reservation ends. |
| Invoiced | `invoiced` | Accounting | The client has been billed. |
| Paid | `paid` | Accounting | The client has paid. |

Any warehouse employee can start packaging, mark the order pending shipment, and send it. Any accountant can invoice it and mark it paid.

## Cancellation

Sales can cancel a new order. The seller can cancel it while it is taken or confirmed. Warehouse can cancel it while it is pending warehouse, packaging, or pending shipment. A sent order continues through invoiced to paid.

## Stock

Available units are quantity on hand minus units reserved by orders from confirmed through pending shipment. Confirming fails when the warehouse cannot cover the lines. Sending reduces quantity on hand by those lines, and those units are no longer reserved.
