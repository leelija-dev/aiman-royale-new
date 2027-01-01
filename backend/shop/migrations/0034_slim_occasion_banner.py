from django.db import migrations

OLD={'/images/banners/occasion-new-year-2027-desktop-3600x1200.webp':'/images/banners/occasion-new-year-2027-desktop-3600x400.webp'}
OLD_M={'/images/banners/occasion-new-year-2027-mobile-1080x1350.webp':'/images/banners/occasion-new-year-2027-mobile-1080x600.webp'}


def slim(apps, schema_editor):
    """The occasion banner is now a slim strip (9:1 on computers, 9:5 on phones)."""
    HS = apps.get_model('shop', 'HomeSection')
    for old, new in OLD.items():
        HS.objects.filter(image_path=old).update(image_path=new)
    for old, new in OLD_M.items():
        HS.objects.filter(mobile_image_path=old).update(mobile_image_path=new)


class Migration(migrations.Migration):
    dependencies = [('shop', '0033_occasion_banner')]
    operations = [migrations.RunPython(slim, migrations.RunPython.noop)]
