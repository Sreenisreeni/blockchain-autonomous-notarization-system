from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display   = ['email', 'full_name', 'eid_verified', 'is_staff', 'created_at']
    list_filter    = ['eid_verified', 'is_staff', 'is_active']
    search_fields  = ['email', 'full_name', 'eid_number']
    ordering       = ['-created_at']
    fieldsets      = (
        (None,           {'fields': ('email', 'password')}),
        ('Personal',     {'fields': ('full_name', 'phone')}),
        ('eID / Blockchain', {'fields': ('eid_number', 'eid_verified', 'eid_verified_at', 'wallet_address', 'did')}),
        ('Permissions',  {'fields': ('is_active', 'is_staff', 'is_superuser')}),
    )
    add_fieldsets  = ((None, {'fields': ('email', 'full_name', 'password1', 'password2')}),)
