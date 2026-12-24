(function () {
  'use strict';

  var STACK_SELECTOR = '.stack-scroll-x';
  var DRAG_CLASS = 'dragging';
  var MOVE_THRESHOLD = 5;
  var stacks = new Map();
  function cleanup() {
    stacks.forEach(function(item,root){if(!root.isConnected||!root.matches(STACK_SELECTOR)){item();stacks.delete(root);}});
  }

  function onReady(callback) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
      return;
    }

    callback();
  }

  function shouldIgnoreDragTarget(target) {
    return Boolean(
      target &&
        target.closest &&
        target.closest('button, input, select, textarea, label, [role="button"], [contenteditable]:not([contenteditable="false"])')
    );
  }

  function initStackScrollX(root) {
    var scope = root || document;
    var containers = Array.from(scope.querySelectorAll(STACK_SELECTOR));

    if (scope.matches && scope.matches(STACK_SELECTOR)) {
      containers.unshift(scope);
    }

    if (!containers.length) {
      return;
    }

    containers.forEach(function (container) {
      if (stacks.has(container)) {
        return;
      }

      container.dataset.dragReady = '1';
      var controller = new AbortController();
      function listen(type,fn,options){container.addEventListener(type,fn,Object.assign({},typeof options==='boolean'?{capture:options}:options,{signal:controller.signal}));}

      var startX = 0;
      var startY = 0;
      var scrollLeft = 0;
      var hasMoved = false;
      var suppressClick = false;
      var clickTimer = 0;
      var activePointerId = null;
      var addedTabIndex = !container.hasAttribute('tabindex');

      function updateOverflow() {
        var scrollable = container.scrollWidth > container.clientWidth + 2;
        container.classList.toggle('is-scrollable', scrollable);

        if (addedTabIndex) {
          if (scrollable) {
            container.setAttribute('tabindex', '0');
          } else {
            container.removeAttribute('tabindex');
          }
        }
      }

      listen('pointerdown', function (event) {
        window.clearTimeout(clickTimer);
        suppressClick = false;

        if (
          activePointerId !== null || event.pointerType !== 'mouse' || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          shouldIgnoreDragTarget(event.target) || event.target.closest(STACK_SELECTOR) !== container
        ) {
          return;
        }

        if (container.scrollWidth <= container.clientWidth + 2) {
          return;
        }

        hasMoved = false;
        activePointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        scrollLeft = container.scrollLeft;
        window.addEventListener('pointermove', moveDrag, { passive: false });
        window.addEventListener('pointerup', stopDrag);
        window.addEventListener('pointercancel', cancelDrag);
        window.addEventListener('blur', cancelDrag);
      });

      function moveDrag(event) {
        if (activePointerId === null || event.pointerId !== activePointerId) {
          return;
        }

        if (event.buttons === 0) {
          cancelDrag(event);
          return;
        }

        var walk = event.clientX - startX;

        if (!hasMoved && Math.abs(walk) > MOVE_THRESHOLD && Math.abs(walk) > Math.abs(event.clientY - startY)) {
          hasMoved = true;
          suppressClick = true;
          container.classList.add(DRAG_CLASS);

          // Capture only after a horizontal drag so ordinary link clicks keep their target.
          if (typeof container.setPointerCapture === 'function') {
            try {
              container.setPointerCapture(event.pointerId);
            } catch (error) {}
          }
        }

        if (!hasMoved) {
          return;
        }

        container.scrollLeft = scrollLeft - walk;

        event.preventDefault();
      }

      listen('lostpointercapture', cancelDrag);
      listen('dragstart', function (event) {
        if (activePointerId !== null) {
          event.preventDefault();
        }
      });
      listen('selectstart', function (event) {
        if (hasMoved) {
          event.preventDefault();
        }
      });
      listen('load', updateOverflow, true);

      listen(
        'click',
        function (event) {
          if (!suppressClick || event.detail === 0) {
            return;
          }

          suppressClick = false;
          event.preventDefault();
          event.stopImmediatePropagation();
        },
        true
      );

      function finishDrag(event, cancelled) {
        if (activePointerId === null || (event && event.pointerId !== undefined && event.pointerId !== activePointerId)) {
          return;
        }

        var pointerId = activePointerId;
        activePointerId = null;
        window.removeEventListener('pointermove', moveDrag);
        window.removeEventListener('pointerup', stopDrag);
        window.removeEventListener('pointercancel', cancelDrag);
        window.removeEventListener('blur', cancelDrag);
        container.classList.remove(DRAG_CLASS);

        if (typeof container.releasePointerCapture === 'function') {
          try {
            container.releasePointerCapture(pointerId);
          } catch (error) {}
        }

        if (hasMoved && !cancelled) {
          clickTimer = window.setTimeout(function () {
            suppressClick = false;
          }, 300);
        } else {
          suppressClick = false;
        }
        hasMoved = false;
      }

      function stopDrag(event) {
        finishDrag(event, false);
      }

      function cancelDrag(event) {
        finishDrag(event, true);
      }

      if ('ResizeObserver' in window) {
        var resizeObserver = new ResizeObserver(updateOverflow);
        resizeObserver.observe(container);
        Array.from(container.children).forEach(function (child) {
          resizeObserver.observe(child);
        });
      } else {
        window.addEventListener('resize', updateOverflow, { passive: true });
      }

      if ('MutationObserver' in window) {
        var mutationObserver = new MutationObserver(function (records) {
          if (resizeObserver) {
            records.forEach(function (record) {
              Array.from(record.removedNodes).forEach(function (child) {
                if (child.nodeType === 1) { resizeObserver.unobserve(child); }
              });
              Array.from(record.addedNodes).forEach(function (child) {
                if (child.nodeType === 1) { resizeObserver.observe(child); }
              });
            });
          }
          updateOverflow();
        });
        mutationObserver.observe(container, { childList: true });
      }

      stacks.set(container,function(){
        cancelDrag();clearTimeout(clickTimer);controller.abort();
        if(resizeObserver)resizeObserver.disconnect();if(mutationObserver)mutationObserver.disconnect();
        window.removeEventListener('resize',updateOverflow);delete container.dataset.dragReady;
      });
      updateOverflow();
    });
  }

  function init(root) {
    root=root||document;
    if(window.FTM_UI?.stack) initStackScrollX(root);
  }

  window.fptInitUiUtils = init;
  window.fptCleanupUiUtils = cleanup;
  onReady(function () {
    if(!window.FTMAssets)init(document);
  });

  document.addEventListener('fptLazyRegionLoaded', function (event) {
    if (!window.FTMAssets && event.detail && event.detail.content) {
      init(event.detail.content);
    }
  });
})();
