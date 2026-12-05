/* on a live server this page can be shown at any URL, so load files from the site root */if(/^https?:$/.test(location.protocol))document.write('<base href="/">');
