// ==UserScript==
// @name         BUeLearning Plus — Calendar submission status
// @namespace    buelearning-plus
// @version      0.1.1
// @description  Show the submission status of Moodle assignments on the calendar.
// @match        https://buelearning.hkbu.edu.hk/my/
// @match        https://buelearning.hkbu.edu.hk/my/index.php
// @match        https://buelearning.hkbu.edu.hk/calendar/view.php*
// @run-at       document-start
// @grant        none
// @sandbox      raw
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    const calendarSelector = '[data-template="core_calendar/month_detailed"]';
    const calendarLinks = `${calendarSelector} ` +
        'li[data-event-component="mod_assign"][data-event-eventtype="due"] > a[data-event-id][href]';
    const assignmentPath = '/mod/assign/view.php';
    const statusLabels = {
        loading: 'Checking submission status…',
        submitted: 'Submitted for grading',
        missing: 'No submission',
        draft: 'Draft (not submitted)',
        reopened: 'Reopened for another submission',
        unknown: 'Submission status unavailable',
    };
    const pageStatuses = new Map([
        ['submitted for grading', 'submitted'],
        ['draft (not submitted)', 'draft'],
        ['reopened', 'reopened'],
        ['no submission', 'missing'],
    ]);

    const styles = document.createElement('style');
    styles.textContent = `
        ${calendarLinks} > .calendar-circle {
            border-color: var(--buelearning-status-border, #626a73) !important;
            background-color: var(--buelearning-status-background, #f0f2f4) !important;
        }
        .calendar-circle[data-buelearning-status="submitted"] {
            --buelearning-status-border: #146536;
            --buelearning-status-background: #e4f6e9;
        }
        .calendar-circle[data-buelearning-status="missing"],
        .calendar-circle[data-buelearning-status="draft"],
        .calendar-circle[data-buelearning-status="reopened"] {
            --buelearning-status-border: #a12828;
            --buelearning-status-background: #fff0ee;
        }
    `;

    // Color matching dots as soon as they appear, including when Moodle replaces the month.
    if (document.documentElement) {
        (document.head ?? document.documentElement).append(styles);
    } else {
        const waitForRoot = new MutationObserver(() => {
            if (!document.documentElement) return;
            waitForRoot.disconnect();
            (document.head ?? document.documentElement).append(styles);
        });
        waitForRoot.observe(document, { childList: true });
    }

    function assignmentId(link) {
        const url = new URL(link.getAttribute('href'), location.origin);
        const id = url.searchParams.get('id');
        if (url.origin === location.origin && url.pathname === assignmentPath && /^\d+$/.test(id ?? '')) {
            return id;
        }
        return null;
    }

    function parseCourseStatuses(html) {
        const page = document.createElement('template');
        page.innerHTML = html;
        const result = new Map();

        for (const cell of page.content.querySelectorAll('td[data-mdl-overview-item="submissionstatus"]')) {
            const link = cell.closest('tr').querySelector(`a[href*="${assignmentPath}"]`);
            const id = link && assignmentId(link);
            if (!id) continue;
            const label = cell.getAttribute('data-mdl-overview-value') ?? cell.textContent;
            result.set(id, pageStatuses.get(label.trim().replace(/\s+/g, ' ').toLowerCase()) ?? 'unknown');
        }
        return result;
    }

    async function readCourseStatuses(courseId) {
        // Moodle redirects the old assignment index to the course overview.
        const url = new URL('/course/overview.php', location.origin);
        url.searchParams.set('id', courseId);
        url.searchParams.set('expand[]', 'assign');
        try {
            const response = await fetch(url, {
                mode: 'same-origin',
                credentials: 'same-origin',
                cache: 'no-store',
                redirect: 'error',
                signal: AbortSignal.timeout(10000),
            });
            return response.ok ? parseCourseStatuses(await response.text()) : new Map();
        } catch {
            return new Map();
        }
    }

    function markDot(link, dot, name, status) {
        const description = `${name}: ${statusLabels[status]}`;
        if (dot.dataset.buelearningStatus === status && link.title === description) return;

        dot.dataset.buelearningStatus = status;
        dot.setAttribute('aria-hidden', 'true');
        link.title = description;
        link.setAttribute('aria-label', description);
    }

    const eventCourses = new Map();
    const courseResults = new Map();
    const pendingCourses = new Set();
    const maxConcurrentRequests = 4;
    const reuseForMs = 15000;
    let refreshBefore = -Infinity;
    let resolvingEvents = false;
    let frame = null;

    async function resolveEventCourses(eventIds) {
        resolvingEvents = true;
        try {
            const ajax = await new Promise((resolve, reject) => window.require(['core/ajax'], resolve, reject));
            const requests = eventIds.map(eventId => ({
                methodname: 'core_calendar_get_calendar_event_by_id',
                args: { eventid: Number(eventId) },
            }));
            const responses = await Promise.allSettled(ajax.call(requests, true, true, true, 10000));
            for (const [index, response] of responses.entries()) {
                const courseId = response.value?.event?.course?.id;
                eventCourses.set(eventIds[index], Number.isSafeInteger(courseId) && courseId > 0 ? courseId : null);
            }
        } catch {
            for (const eventId of eventIds) eventCourses.set(eventId, null);
        }
        resolvingEvents = false;
        scheduleScan();
    }

    async function updateCourse(courseId) {
        pendingCourses.add(courseId);
        const statusesByAssignment = await readCourseStatuses(courseId);
        courseResults.set(courseId, { statusesByAssignment, checkedAt: Date.now() });
        pendingCourses.delete(courseId);
        scheduleScan();
    }

    function scanCalendar() {
        frame = null;
        const unresolvedEvents = new Set();
        for (const link of document.querySelectorAll(calendarLinks)) {
            const dot = link.querySelector('.calendar-circle');
            const name = link.querySelector('.eventname')?.textContent.trim();
            const id = assignmentId(link);
            const eventId = link.dataset.eventId;
            if (!dot || !name || !id || !/^\d+$/.test(eventId)) continue;
            if (!dot.dataset.buelearningStatus) markDot(link, dot, name, 'loading');

            const courseId = eventCourses.get(eventId);
            if (courseId === undefined) {
                unresolvedEvents.add(eventId);
                continue;
            }
            if (courseId === null) {
                markDot(link, dot, name, 'unknown');
                continue;
            }

            const result = courseResults.get(courseId);
            if (result) {
                markDot(link, dot, name, result.statusesByAssignment.get(id) ?? 'unknown');
                if (result.checkedAt >= refreshBefore) continue;
            }
            if (!pendingCourses.has(courseId) && pendingCourses.size < maxConcurrentRequests) {
                void updateCourse(courseId);
            }
        }
        if (unresolvedEvents.size && !resolvingEvents) {
            void resolveEventCourses([...unresolvedEvents].slice(0, 25));
        }
    }

    function scheduleScan() {
        frame ??= requestAnimationFrame(scanCalendar);
    }

    function refreshCalendar() {
        // Completing a request can advance the queue without expiring earlier results.
        refreshBefore = Date.now() - reuseForMs;
        scheduleScan();
    }

    function startCalendar() {
        const observer = new MutationObserver(records => {
            const calendarChanged = records.some(({ target, addedNodes }) =>
                target.closest?.(calendarSelector) || [...addedNodes].some(node =>
                    node.matches?.(calendarSelector) || node.querySelector?.(calendarSelector),
                ),
            );
            if (calendarChanged) refreshCalendar();
        });
        observer.observe(document.querySelector('#region-main') ?? document.body, { childList: true, subtree: true });
        window.addEventListener('focus', refreshCalendar);
        window.addEventListener('pageshow', refreshCalendar);
        refreshCalendar();
    }

    function startWhenMoodleIsReady() {
        if (typeof window.require === 'function' || document.readyState === 'complete') {
            startCalendar();
        } else {
            window.addEventListener('load', startCalendar, { once: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startWhenMoodleIsReady, { once: true });
    } else {
        startWhenMoodleIsReady();
    }
})();
