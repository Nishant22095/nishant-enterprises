-- ========================================
-- Migration 006
-- Database Performance Indexes
-- ========================================

-- Customers
CREATE INDEX idx_customers_phone
ON customers(phone);


-- Enquiries
CREATE INDEX idx_enquiries_customer
ON enquiries(customer_id);

CREATE INDEX idx_enquiries_service
ON enquiries(service_id);

CREATE INDEX idx_enquiries_status_created
ON enquiries(status, created_at DESC);


-- Bookings
CREATE INDEX idx_bookings_customer
ON bookings(customer_id);

CREATE INDEX idx_bookings_service
ON bookings(service_id);

CREATE INDEX idx_bookings_status_date
ON bookings(status, booking_date);


-- Reviews
CREATE INDEX idx_reviews_customer
ON reviews(customer_id);

CREATE INDEX idx_reviews_service
ON reviews(service_id);

CREATE INDEX idx_reviews_status_created
ON reviews(status, created_at DESC);


-- Gallery
CREATE INDEX idx_gallery_service_active_sort
ON gallery(service_id, is_active, sort_order);


-- Notifications
CREATE INDEX idx_notifications_status_retry
ON notifications(status, next_retry_at);

CREATE INDEX idx_notifications_enquiry
ON notifications(enquiry_id);

CREATE INDEX idx_notifications_booking
ON notifications(booking_id);

CREATE INDEX idx_notifications_review
ON notifications(review_id);


-- Activity Logs
CREATE INDEX idx_activity_logs_admin_created
ON activity_logs(admin_id, created_at DESC);

CREATE INDEX idx_activity_logs_resource
ON activity_logs(resource_type, resource_id);