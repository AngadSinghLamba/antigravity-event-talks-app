import os
import time
import hashlib
import requests
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify, request
from bs4 import BeautifulSoup

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 300 # 5 minutes

def get_hash(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest()[:12]

def fetch_and_parse_feed(force_refresh=False):
    now = time.time()
    if not force_refresh and cache["data"] and (now - cache["last_fetched"] < CACHE_DURATION):
        return cache["data"], "cached"

    try:
        # Fetch the XML feed with a timeout
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        xml_content = response.content
    except Exception as e:
        # If fetch fails but we have cached data, return it with a warning
        if cache["data"]:
            return cache["data"], f"failed_using_cache: {str(e)}"
        raise RuntimeError(f"Failed to fetch feed and no cache available: {str(e)}")

    try:
        # Parse XML
        root = ET.fromstring(xml_content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            date_str = title.text if title is not None else 'Unknown Date'
            
            updated_elem = entry.find('atom:updated', ns)
            updated = updated_elem.text if updated_elem is not None else ''
            
            link_elem = entry.find("atom:link[@rel='alternate']", ns)
            link = link_elem.attrib['href'] if link_elem is not None else ''
            
            content_elem = entry.find('atom:content', ns)
            if content_elem is None:
                continue
                
            content_html = content_elem.text
            if not content_html:
                continue
                
            soup = BeautifulSoup(content_html, 'html.parser')
            
            # Split the HTML content by h3 headers (which specify categories)
            current_item = None
            item_index = 0
            
            # BeautifulSoup contents can include NavigableString and Tag
            for child in soup.contents:
                # If child is a Tag and is <h3>, we found a new update block
                if getattr(child, 'name', None) == 'h3':
                    if current_item:
                        current_item['text'] = BeautifulSoup(current_item['html'], 'html.parser').get_text().strip()
                        current_item['id'] = get_hash(f"{date_str}_{current_item['category']}_{item_index}")
                        entries.append(current_item)
                        item_index += 1
                    
                    current_item = {
                        'date': date_str,
                        'updated': updated,
                        'link': link,
                        'category': child.get_text().strip(),
                        'html': ''
                    }
                elif child.name is not None and current_item is not None:
                    # Append elements belonging to the current update block
                    current_item['html'] += str(child)
                elif isinstance(child, str) and current_item is not None:
                    # Handle raw text elements if any
                    current_item['html'] += child
                    
            # Add the last item of this entry
            if current_item:
                current_item['text'] = BeautifulSoup(current_item['html'], 'html.parser').get_text().strip()
                current_item['id'] = get_hash(f"{date_str}_{current_item['category']}_{item_index}")
                entries.append(current_item)
                
        # Update cache
        cache["data"] = entries
        cache["last_fetched"] = now
        return entries, "fresh"
        
    except Exception as e:
        if cache["data"]:
            return cache["data"], f"parsing_failed_using_cache: {str(e)}"
        raise RuntimeError(f"Failed to parse feed: {str(e)}")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        entries, status = fetch_and_parse_feed(force_refresh=force_refresh)
        return jsonify({
            "success": True,
            "status": status,
            "count": len(entries),
            "last_fetched": cache["last_fetched"],
            "data": entries
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    # Get port from environment or default to 5000
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
