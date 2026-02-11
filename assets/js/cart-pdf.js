/*
 * cart-pdf.js
 *
 * Provide a simple mechanism for users to download their quote basket
 * as a PDF.  Due to strict Content-Security-Policy rules, we cannot
 * embed external libraries here.  Instead this script attaches a
 * click handler to the PDF button that invokes the browser's native
 * print dialog.  Modern browsers allow printing to PDF, giving the user
 * full control over naming and saving the file.  If the print dialog is
 * blocked by the environment, nothing else happens.
 */

document.addEventListener('DOMContentLoaded', function(){
  var btn = document.getElementById('cartPdfBtn');
  if(btn){
    btn.addEventListener('click', function(){
      try{
        window.print();
      } catch(err){
        
        try{ if (window.KavicoUtils && window.KavicoUtils.toast){ window.KavicoUtils.toast('خطا در چاپ PDF. لطفاً دوباره تلاش کنید.'); } }catch(_e){}
      }
    });
  }
});