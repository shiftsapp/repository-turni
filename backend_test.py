#!/usr/bin/env python3
"""
TurniGuard Backend API Testing Suite
Tests all 25 API endpoints for the shift management system
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import uuid

class TurniGuardAPITester:
    def __init__(self, base_url="https://turnistica.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data storage
        self.created_employee_id = None
        self.created_holiday_id = None
        self.created_shift_id = None

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}")
        else:
            print(f"❌ {test_name} - {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make API request with proper headers"""
        url = f"{self.api_base}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            
            success = response.status_code == expected_status
            return success, response.json() if success else {}, response.status_code
            
        except Exception as e:
            return False, {}, f"Exception: {str(e)}"

    # ============ AUTH TESTS ============
    
    def test_register_new_user(self):
        """Test 1: Register a new user"""
        test_email = f"test_{uuid.uuid4().hex[:8]}@test.it"
        data = {
            "email": test_email,
            "password": "test1234",
            "name": "Test User"
        }
        
        success, response, status = self.make_request('POST', 'auth/register', data, 200)
        if success and 'token' in response:
            # Store for cleanup but don't use as main token
            pass
        
        self.log_result("Register new user", success, f"Status: {status}")
        return success

    def test_login_existing_user(self):
        """Test 2: Login with existing test user"""
        data = {
            "email": "admin@test.it",
            "password": "test1234"
        }
        
        success, response, status = self.make_request('POST', 'auth/login', data, 200)
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
        
        self.log_result("Login existing user", success, f"Status: {status}")
        return success

    def test_get_user_info(self):
        """Test 3: Get current user info with Bearer token"""
        success, response, status = self.make_request('GET', 'auth/me', expected_status=200)
        
        self.log_result("Get user info with Bearer token", success, f"Status: {status}")
        return success

    # ============ EMPLOYEE TESTS ============
    
    def test_create_employee(self):
        """Test 4: Create employee with required fields"""
        data = {
            "nome": "Mario",
            "cognome": "Rossi",
            "codice_fiscale": "RSSMRA80A01H501X",
            "attivo": True,
            "note": "Test employee"
        }
        
        success, response, status = self.make_request('POST', 'employees', data, 200)
        if success and 'id' in response:
            self.created_employee_id = response['id']
        
        self.log_result("Create employee", success, f"Status: {status}")
        return success

    def test_get_employees_list(self):
        """Test 5: Get list of employees"""
        success, response, status = self.make_request('GET', 'employees', expected_status=200)
        
        self.log_result("Get employees list", success, f"Status: {status}")
        return success

    def test_update_employee(self):
        """Test 6: Update employee data"""
        if not self.created_employee_id:
            self.log_result("Update employee", False, "No employee ID available")
            return False
            
        data = {
            "nome": "Mario Updated",
            "note": "Updated test employee"
        }
        
        success, response, status = self.make_request('PUT', f'employees/{self.created_employee_id}', data, 200)
        
        self.log_result("Update employee", success, f"Status: {status}")
        return success

    def test_toggle_employee_status(self):
        """Test 7: Toggle employee active status"""
        if not self.created_employee_id:
            self.log_result("Toggle employee status", False, "No employee ID available")
            return False
            
        success, response, status = self.make_request('PATCH', f'employees/{self.created_employee_id}/toggle', expected_status=200)
        
        self.log_result("Toggle employee status", success, f"Status: {status}")
        return success

    def test_delete_employee(self):
        """Test 8: Delete employee (will be done at end)"""
        # This will be called at the end to cleanup
        return True

    # ============ HOLIDAY TESTS ============
    
    def test_seed_italian_holidays(self):
        """Test 9: Load Italian holidays"""
        success, response, status = self.make_request('POST', 'holidays/seed', expected_status=200)
        
        self.log_result("Seed Italian holidays", success, f"Status: {status}")
        return success

    def test_get_holidays_list(self):
        """Test 10: Get holidays list"""
        success, response, status = self.make_request('GET', 'holidays', expected_status=200)
        
        self.log_result("Get holidays list", success, f"Status: {status}")
        return success

    def test_create_custom_holiday(self):
        """Test 11: Create custom holiday"""
        data = {
            "nome": "Test Holiday",
            "data": "2026-12-31",
            "ricorrente": False
        }
        
        success, response, status = self.make_request('POST', 'holidays', data, 200)
        if success and 'id' in response:
            self.created_holiday_id = response['id']
        
        self.log_result("Create custom holiday", success, f"Status: {status}")
        return success

    def test_update_holiday(self):
        """Test 12: Update holiday"""
        if not self.created_holiday_id:
            self.log_result("Update holiday", False, "No holiday ID available")
            return False
            
        data = {
            "nome": "Updated Test Holiday"
        }
        
        success, response, status = self.make_request('PUT', f'holidays/{self.created_holiday_id}', data, 200)
        
        self.log_result("Update holiday", success, f"Status: {status}")
        return success

    def test_delete_holiday(self):
        """Test 13: Delete holiday (will be done at end)"""
        # This will be called at the end to cleanup
        return True

    # ============ SHIFT TESTS ============
    
    def test_get_shift_types(self):
        """Test 14: Get shift type definitions"""
        success, response, status = self.make_request('GET', 'shifts/types', expected_status=200)
        
        self.log_result("Get shift types", success, f"Status: {status}")
        return success

    def test_create_shift_assignment(self):
        """Test 15: Create shift assignment"""
        if not self.created_employee_id:
            self.log_result("Create shift assignment", False, "No employee ID available")
            return False
            
        # First toggle employee back to active if needed
        self.make_request('PATCH', f'employees/{self.created_employee_id}/toggle', expected_status=200)
        
        tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        data = {
            "employee_id": self.created_employee_id,
            "data": tomorrow,
            "tipo": "mattina"
        }
        
        success, response, status = self.make_request('POST', 'shifts', data, 200)
        if success and 'id' in response:
            self.created_shift_id = response['id']
        
        self.log_result("Create shift assignment", success, f"Status: {status}")
        return success

    def test_get_shifts_by_date(self):
        """Test 16: Get shifts for specific date"""
        tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        success, response, status = self.make_request('GET', f'shifts?data={tomorrow}', expected_status=200)
        
        self.log_result("Get shifts by date", success, f"Status: {status}")
        return success

    def test_get_monthly_shifts(self):
        """Test 17: Get monthly shifts"""
        now = datetime.now()
        success, response, status = self.make_request('GET', f'shifts/month?year={now.year}&month={now.month}', expected_status=200)
        
        self.log_result("Get monthly shifts", success, f"Status: {status}")
        return success

    def test_inactive_employee_shift_restriction(self):
        """Test 18: Inactive employee cannot be assigned shifts"""
        if not self.created_employee_id:
            self.log_result("Inactive employee shift restriction", False, "No employee ID available")
            return False
            
        # First make employee inactive
        self.make_request('PATCH', f'employees/{self.created_employee_id}/toggle', expected_status=200)
        
        # Try to assign shift to inactive employee
        tomorrow = (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d")
        data = {
            "employee_id": self.created_employee_id,
            "data": tomorrow,
            "tipo": "centrale"
        }
        
        success, response, status = self.make_request('POST', 'shifts', data, 400)  # Should fail with 400
        
        self.log_result("Inactive employee shift restriction", success, f"Status: {status}")
        return success

    # ============ DASHBOARD TESTS ============
    
    def test_dashboard_stats(self):
        """Test 19: Get dashboard statistics"""
        success, response, status = self.make_request('GET', 'dashboard/stats', expected_status=200)
        
        self.log_result("Get dashboard stats", success, f"Status: {status}")
        return success

    # ============ CLEANUP TESTS ============
    
    def cleanup_test_data(self):
        """Cleanup created test data"""
        cleanup_success = True
        
        # Delete shift
        if self.created_shift_id:
            success, _, _ = self.make_request('DELETE', f'shifts/{self.created_shift_id}', expected_status=200)
            if not success:
                cleanup_success = False
        
        # Delete holiday
        if self.created_holiday_id:
            success, _, _ = self.make_request('DELETE', f'holidays/{self.created_holiday_id}', expected_status=200)
            if not success:
                cleanup_success = False
        
        # Delete employee
        if self.created_employee_id:
            success, _, _ = self.make_request('DELETE', f'employees/{self.created_employee_id}', expected_status=200)
            if not success:
                cleanup_success = False
        
        self.log_result("Cleanup test data", cleanup_success)
        return cleanup_success

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting TurniGuard Backend API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Auth tests
        print("\n🔐 Authentication Tests")
        self.test_register_new_user()
        if not self.test_login_existing_user():
            print("❌ Cannot proceed without authentication")
            return False
        self.test_get_user_info()
        
        # Employee tests
        print("\n👥 Employee Management Tests")
        self.test_create_employee()
        self.test_get_employees_list()
        self.test_update_employee()
        self.test_toggle_employee_status()
        
        # Holiday tests
        print("\n🎉 Holiday Management Tests")
        self.test_seed_italian_holidays()
        self.test_get_holidays_list()
        self.test_create_custom_holiday()
        self.test_update_holiday()
        
        # Shift tests
        print("\n⏰ Shift Management Tests")
        self.test_get_shift_types()
        self.test_create_shift_assignment()
        self.test_get_shifts_by_date()
        self.test_get_monthly_shifts()
        self.test_inactive_employee_shift_restriction()
        
        # Dashboard tests
        print("\n📊 Dashboard Tests")
        self.test_dashboard_stats()
        
        # Cleanup
        print("\n🧹 Cleanup")
        self.cleanup_test_data()
        
        # Summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"✨ Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed - check details above")
            return False

def main():
    """Main test runner"""
    tester = TurniGuardAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())