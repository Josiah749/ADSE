async function processOrders(inputUrl, outputFilename = 'summary.json') {
    try {
        // 1. Fetch & Parse JSON from a URL or local server path
        const response = await fetch(inputUrl);
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        let totalRevenue = 0;
        const validOrders = [];
        const unitsSoldBySku = {};
        for (const order of data.orders || []) {
            // 2. Filter Active Orders
            if (order.status === 'cancelled') continue;
            let orderTotal = 0;
            for (const item of order.items || []) {
                // Bonus: Safely handle string prices and missing quantities
                const price = Number(item.price) || 0;
                const qty = item.qty !== undefined ? Number(item.qty) : 1;
                // 3. Calculate item subtotal
                orderTotal += price * qty;
                // 5b. Aggregate units sold per SKU
                if (item.sku) {
                    unitsSoldBySku[item.sku] = (unitsSoldBySku[item.sku] || 0) + qty;
                }
            }
            // 4. Apply 10% VIP Discount if applicable
            if (order.customer?.vip === true) {
                orderTotal *= 0.9;
            }
            // Round to 2 decimal places
            const finalTotal = Number(orderTotal.toFixed(2));
            totalRevenue += finalTotal;
            validOrders.push({
                order_id: order.order_id,
                customer_name: order.customer?.name || 'Unknown',
                final_total: finalTotal,
            });
        }
        // Build final summary object
        const summary = {
            store: data.store,
            total_revenue: Number(totalRevenue.toFixed(2)),
            valid_orders: validOrders,
            units_sold_by_sku: unitsSoldBySku,
        };
        // 6. Serialize Output & Trigger Browser Download
        const jsonString = JSON.stringify(summary, null, 2);
        console.log('Processed Summary:', jsonString);
 downloadJsonFile(jsonString, outputFilename);
    } catch (error) {
        console.error('Error processing JSON orders:', error.message);
    }
}
function downloadJsonFile(jsonString, filename) {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
processOrders('./orders.json', 'summary.json');